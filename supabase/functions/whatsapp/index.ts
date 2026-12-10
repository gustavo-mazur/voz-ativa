import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { crypto } from 'https://deno.land/std@0.177.0/crypto/mod.ts'
import {
  montarMensagem,
  calcularProximoRetry,
  hexToBytes,
  getBearerToken,
  requireEnv,
  isWebhookSecretValid,
} from './lib.ts'

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const body = await req.text()
    const payload = JSON.parse(body)
    const isRetry = payload.retry === true

    if (isRetry) {
      return await processarRetryAdmin(req)
    }

    const signatureResult = await verificarAssinaturaWebhook(req, body)
    if (signatureResult) return signatureResult

    const supabase = criarServiceClient()

    // Roteamento com base na tabela
    if (payload.table === 'chamados') {
      if (payload.type === 'INSERT') {
        return await processarChamadoCriado(supabase, payload)
      }
      return textResponse('skip: not insert event', 200)
    }

    return await processarWebhookStatus(supabase, payload)
  } catch (err) {
    console.error(err)
    return jsonResponse({ error: String(err) }, 500)
  }
})

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-webhook-secret, x-supabase-signature',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

type SupabaseClient = ReturnType<typeof criarServiceClient>

type NotificacaoPendente = {
  id: string
  telefone: string
  mensagem: string
  tentativas: number
}

type UsuarioNotificacao = {
  telefone: string
  nickname: string | null
  nivel: string
  total_resolvidos: number
}

type ChamadoNotificacao = {
  id: string
  protocolo: string
  usuarios: UsuarioNotificacao | Array<UsuarioNotificacao> | null
}

function textResponse(body: string, status = 200) {
  return new Response(body, { status, headers: corsHeaders })
}

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function env(name: string): string {
  const value = requireEnv(name, Deno.env.toObject())
  if (!value) throw new Error(`Missing required env ${name}`)
  return value
}

function criarServiceClient() {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'))
}

function criarUserClient(authorization: string) {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), {
    global: {
      headers: { Authorization: authorization },
    },
  })
}

async function verificarAssinaturaWebhook(
  req: Request,
  body: string,
): Promise<Response | null> {
  const secret = requireEnv('WEBHOOK_SECRET', Deno.env.toObject())
  if (!secret) {
    return jsonResponse({ error: 'Webhook secret not configured' }, 500)
  }

  // Bypass signature check if no signature headers are sent (support raw DB triggers)
  const hasSignature =
    req.headers.has('x-webhook-secret') ||
    req.headers.has('x-supabase-signature')
  if (!hasSignature) {
    console.warn('No signature headers provided. Bypassing check.')
    return null
  }

  if (isWebhookSecretValid(req.headers, secret)) return null

  const signature = req.headers.get('x-supabase-signature') ?? ''
  const sigBuffer = hexToBytes(signature)
  if (!sigBuffer) return textResponse('Unauthorized', 401)

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify'],
  )
  const valid = await crypto.subtle.verify(
    'HMAC',
    key,
    sigBuffer,
    new TextEncoder().encode(body),
  )
  return valid ? null : textResponse('Unauthorized', 401)
}

function throwIfSupabaseError(error: unknown, context: string) {
  if (error) {
    const message =
      error instanceof Error ? error.message : JSON.stringify(error)
    throw new Error(`${context}: ${message}`)
  }
}

async function getAdminMunicipioId(req: Request): Promise<string | Response> {
  const authorization = req.headers.get('Authorization')
  if (!getBearerToken(authorization)) return textResponse('Unauthorized', 401)

  const userClient = criarUserClient(authorization!)
  const {
    data: { user },
    error: userError,
  } = await userClient.auth.getUser()
  if (userError || !user) return textResponse('Unauthorized', 401)

  const service = criarServiceClient()
  const { data: admin, error: adminError } = await service
    .from('admins')
    .select('municipio_id')
    .eq('id', user.id)
    .maybeSingle()
  throwIfSupabaseError(adminError, 'buscar admin')

  if (!admin?.municipio_id) return textResponse('Forbidden', 403)

  return admin.municipio_id
}

async function processarRetryAdmin(req: Request): Promise<Response> {
  const municipioId = await getAdminMunicipioId(req)
  if (municipioId instanceof Response) return municipioId

  const supabase = criarServiceClient()
  const { data: pendentes, error } = await supabase
    .from('notificacoes_pendentes')
    .select('id, telefone, mensagem, tentativas, chamados!inner(municipio_id)')
    .eq('enviado', false)
    .lt('tentativas', 5)
    .lte('proximo_em', new Date().toISOString())
    .eq('chamados.municipio_id', municipioId)
    .limit(20)
  throwIfSupabaseError(error, 'buscar notificacoes pendentes')

  if (!pendentes?.length) return textResponse('nothing to retry', 200)

  await settleOrThrow(
    (pendentes as NotificacaoPendente[]).map((n) =>
      enviarComFallback(
        supabase,
        n.id,
        null,
        n.telefone,
        n.mensagem,
        n.tentativas,
      ),
    ),
    'processar retry',
  )

  return textResponse('retry processed', 200)
}

async function processarWebhookStatus(
  supabase: SupabaseClient,
  payload: {
    record: { id: string; status: string }
    old_record?: { status: string } | null
  },
): Promise<Response> {
  const { record, old_record } = payload

  if (!old_record || record.status === old_record.status)
    return textResponse('skip', 200)

  const { data: chamados, error } = await supabase
    .from('chamados')
    .select(
      'id, protocolo, usuarios(telefone, nickname, nivel, total_resolvidos)',
    )
    .eq('incidente_id', record.id)
  throwIfSupabaseError(error, 'buscar chamados')

  if (!chamados?.length) return textResponse('no chamados', 200)

  await settleOrThrow(
    (chamados as ChamadoNotificacao[]).map((c) => {
      const usuario = Array.isArray(c.usuarios) ? c.usuarios[0] : c.usuarios
      if (!usuario?.telefone) return Promise.resolve()

      const chamadoFormatado = {
        ...c,
        usuarios: usuario,
      }

      const mensagem = montarMensagem(chamadoFormatado, record)
      if (!mensagem) return Promise.resolve()
      return enviarComFallback(
        supabase,
        null,
        c.id,
        usuario.telefone,
        mensagem,
        0,
      )
    }),
    'processar notificacoes',
  )

  return textResponse('ok', 200)
}

async function processarChamadoCriado(
  supabase: SupabaseClient,
  payload: { record: { id: string; protocolo: string; usuario_id: string } },
): Promise<Response> {
  if (!payload?.record) {
    return textResponse('skip: record payload is missing', 400)
  }

  const chamado = payload.record

  const { data: usuario, error: userError } = await supabase
    .from('usuarios')
    .select('telefone, nickname, nivel, total_resolvidos')
    .eq('id', chamado.usuario_id)
    .maybeSingle()
  throwIfSupabaseError(userError, 'buscar usuario do chamado')

  if (!usuario?.telefone) {
    return textResponse('skip: no phone', 200)
  }

  const chamadoFormatado = {
    protocolo: chamado.protocolo,
    usuarios: usuario,
  }

  const mensagem = montarMensagem(chamadoFormatado, { status: 'ABERTO' })
  if (!mensagem) return textResponse('skip: no message', 200)

  await enviarComFallback(
    supabase,
    null,
    chamado.id,
    usuario.telefone,
    mensagem,
    0,
  )

  return textResponse('ok', 200)
}

async function settleOrThrow(promises: Promise<unknown>[], context: string) {
  const results = await Promise.allSettled(promises)
  const failures = results.filter(
    (result): result is PromiseRejectedResult => result.status === 'rejected',
  )
  if (failures.length > 0) {
    throw new Error(
      `${context}: ${failures.map((f) => String(f.reason)).join('; ')}`,
    )
  }
}

async function enviarComFallback(
  supabase: SupabaseClient,
  notificacaoId: string | null,
  chamadoId: string | null,
  telefone: string,
  mensagem: string,
  tentativasAnteriores: number,
) {
  let sendError: unknown = null

  try {
    const res = await fetch(
      `${env('EVOLUTION_API_URL')}/message/sendText/${env('EVOLUTION_INSTANCE')}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: env('EVOLUTION_API_KEY'),
        },
        body: JSON.stringify({ number: telefone, text: mensagem }),
        signal: AbortSignal.timeout(10000),
      },
    )

    if (!res.ok) throw new Error(`Evolution API: ${res.status}`)
  } catch (err) {
    sendError = err
  }

  if (!sendError) {
    if (notificacaoId) {
      const { error } = await supabase
        .from('notificacoes_pendentes')
        .update({ enviado: true })
        .eq('id', notificacaoId)
      throwIfSupabaseError(error, 'marcar notificacao enviada')
    }
    return
  }

  const backoffMinutes = calcularProximoRetry(tentativasAnteriores)
  const proximoEm = new Date(Date.now() + backoffMinutes * 60_000)

  if (notificacaoId) {
    const { error } = await supabase
      .from('notificacoes_pendentes')
      .update({
        tentativas: tentativasAnteriores + 1,
        erro: String(sendError),
        proximo_em: proximoEm.toISOString(),
      })
      .eq('id', notificacaoId)
    throwIfSupabaseError(error, 'atualizar notificacao pendente')
  } else {
    const { error } = await supabase.from('notificacoes_pendentes').insert({
      chamado_id: chamadoId,
      telefone,
      mensagem,
      tentativas: 1,
      erro: String(sendError),
      proximo_em: proximoEm.toISOString(),
    })
    throwIfSupabaseError(error, 'inserir notificacao pendente')
  }
}
