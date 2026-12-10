import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { crypto } from 'https://deno.land/std@0.177.0/crypto/mod.ts'
import {
  type ChamadoNoRaio,
  calcularDiasSemResolucao,
  calcularScore,
  filtrarChamadoAtual,
  scoreParaUrgencia,
} from './scoring.ts'

serve(async (req) => {
  const body = await req.text()
  const secret = Deno.env.get('WEBHOOK_SECRET')!

  if (!(await isWebhookRequestAuthorized(req.headers, secret, body))) {
    return new Response('Unauthorized', { status: 401 })
  }

  const record = parseRecordFromBody(body)
  const recordId = getRecordId(record)

  if (!recordId) {
    return new Response('Payload sem chamado valido', { status: 422 })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  )

  const { data: contextoData, error: contextoError } = await supabase
    .rpc('chamado_clustering_context', { p_chamado_id: recordId })
    .single()

  if (contextoError) {
    return new Response('Erro ao buscar contexto de clustering', { status: 500 })
  }

  if (!isClusteringContext(contextoData)) {
    return new Response('Chamado sem contexto de clustering', { status: 422 })
  }

  const contexto = contextoData

  const { data: vizinhos, error: vizinhosError } = await supabase.rpc(
    'chamados_no_raio',
    {
      lat: contexto.lat,
      lng: contexto.lng,
      p_categoria_id: contexto.categoria_id,
      raio_metros: 200,
    },
  )

  if (vizinhosError || !Array.isArray(vizinhos)) {
    return new Response('Erro ao buscar chamados no raio', { status: 500 })
  }

  if (!vizinhos.every(isChamadoNoRaio)) {
    return new Response('Resposta invalida de chamados no raio', { status: 500 })
  }

  const vizinhosSemChamadoAtual = filtrarChamadoAtual(vizinhos, recordId)

  const score = calcularScore({
    categoriaRisco: contexto.nivel_risco,
    diasSemResolucao: calcularDiasSemResolucao(getCriadoEm(record)),
    vizinhosNoRaio: vizinhosSemChamadoAtual.length,
  })
  const urgencia = scoreParaUrgencia(score)

  const incidenteExistente = vizinhosSemChamadoAtual.find(
    (v) => v.incidente_id,
  )

  if (incidenteExistente) {
    const { error: chamadoUpdateError } = await supabase
      .from('chamados')
      .update({ incidente_id: incidenteExistente.incidente_id })
      .eq('id', recordId)

    if (chamadoUpdateError) {
      return new Response('Erro ao atualizar chamado', { status: 500 })
    }

    const { error: incidenteUpdateError } = await supabase
      .from('incidentes')
      .update({
        score_urgencia: score,
        urgencia,
        atualizado_em: new Date().toISOString(),
      })
      .eq('id', incidenteExistente.incidente_id)

    if (incidenteUpdateError) {
      return new Response('Erro ao atualizar incidente', { status: 500 })
    }
  } else {
    const { data: novoIncidente, error: novoIncidenteError } = await supabase
      .from('incidentes')
      .insert({
        municipio_id: contexto.municipio_id,
        categoria_id: contexto.categoria_id,
        score_urgencia: score,
        urgencia,
      })
      .select()
      .single()

    if (novoIncidenteError || !novoIncidente?.id) {
      return new Response('Erro ao criar incidente', { status: 500 })
    }

    const { error: chamadoUpdateError } = await supabase
      .from('chamados')
      .update({ incidente_id: novoIncidente.id })
      .eq('id', recordId)

    if (chamadoUpdateError) {
      return new Response('Erro ao atualizar chamado', { status: 500 })
    }
  }

  return new Response('ok', { status: 200 })
})

type ClusteringContext = {
  id: string
  municipio_id: string
  categoria_id: string
  nivel_risco: 'ALTO' | 'MEDIO' | 'BAIXO'
  lat: number
  lng: number
}

function isClusteringContext(value: unknown): value is ClusteringContext {
  if (!value || typeof value !== 'object') return false
  const row = value as Record<string, unknown>
  return (
    typeof row.id === 'string' &&
    typeof row.municipio_id === 'string' &&
    typeof row.categoria_id === 'string' &&
    (row.nivel_risco === 'ALTO' ||
      row.nivel_risco === 'MEDIO' ||
      row.nivel_risco === 'BAIXO') &&
    typeof row.lat === 'number' &&
    typeof row.lng === 'number'
  )
}

function isChamadoNoRaio(value: unknown): value is ChamadoNoRaio {
  if (!value || typeof value !== 'object') return false
  const row = value as Record<string, unknown>
  return (
    typeof row.id === 'string' &&
    (typeof row.incidente_id === 'string' || row.incidente_id === null)
  )
}

async function isWebhookRequestAuthorized(
  headers: Headers,
  secret: string,
  body: string,
): Promise<boolean> {
  const providedStaticSecret =
    headers.get('x-webhook-secret') ?? headers.get('x-supabase-signature')

  if (providedStaticSecret === secret) return true

  const signature = headers.get('x-supabase-signature') ?? ''
  const sigBuffer = parseHexSignature(signature)
  if (!sigBuffer) return false

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify'],
  )

  return crypto.subtle.verify(
    'HMAC',
    key,
    sigBuffer,
    new TextEncoder().encode(body),
  )
}

function parseHexSignature(signature: string): ArrayBuffer | null {
  if (!signature || signature.length % 2 !== 0) return null
  if (!/^[0-9a-fA-F]+$/.test(signature)) return null

  const bytes = signature.match(/.{2}/g)
  if (!bytes) return null

  const signatureBytes = new Uint8Array(bytes.length)
  bytes.forEach((byte, index) => {
    signatureBytes[index] = parseInt(byte, 16)
  })

  return signatureBytes.buffer
}

function parseRecordFromBody(body: string): unknown {
  try {
    const payload = JSON.parse(body)
    if (!payload || typeof payload !== 'object') return undefined
    return (payload as Record<string, unknown>).record
  } catch {
    return undefined
  }
}

function getRecordId(record: unknown): string | undefined {
  if (!record || typeof record !== 'object') return undefined
  const id = (record as Record<string, unknown>).id
  return typeof id === 'string' ? id : undefined
}

function getCriadoEm(record: unknown): string | undefined {
  if (!record || typeof record !== 'object') return undefined
  const criadoEm = (record as Record<string, unknown>).criado_em
  return typeof criadoEm === 'string' ? criadoEm : undefined
}
