// URL pública do app do cidadão. Configure a secret APP_URL na Edge Function.
const APP_URL = (() => {
  try {
    return Deno.env.get('APP_URL')
  } catch {
    return undefined
  }
})() ?? 'http://localhost:3000'
const RODAPE = '_Voz Ativa — sua cidade, sua voz._'

function saudacao(nickname?: string | null): string {
  return nickname ? `Olá, *${nickname}*! 👋` : 'Olá! 👋'
}

export function montarMensagem(
  chamado: {
    protocolo: string
    usuarios?: {
      nickname?: string | null
      nivel: string
      total_resolvidos: number
    } | null
  },
  incidente: { status: string; secretaria?: string },
): string | null {
  const protocolo = chamado.protocolo
  const link = `${APP_URL}/chamado/${protocolo}`
  const ola = saudacao(chamado.usuarios?.nickname)

  if (incidente.status === 'ABERTO') {
    return (
      `${ola}\n\n` +
      `Recebemos o seu chamado e ele já está com a prefeitura. 🎉\n\n` +
      `📋 Protocolo: *#${protocolo}*\n` +
      `🟢 Status: *Aberto*\n\n` +
      `Acompanhe em tempo real:\n${link}\n\n` +
      RODAPE
    )
  }

  if (incidente.status === 'EM_ANALISE') {
    return (
      `${ola}\n\n` +
      `Boas notícias: a equipe da prefeitura já está avaliando o seu chamado.\n\n` +
      `📋 Protocolo: *#${protocolo}*\n` +
      `🔍 Status: *Em análise*\n\n` +
      `Acompanhe em tempo real:\n${link}\n\n` +
      RODAPE
    )
  }

  if (incidente.status === 'EM_EXECUCAO') {
    const responsavel = incidente.secretaria
      ? `🏛️ Responsável: *${incidente.secretaria}*\n`
      : ''
    return (
      `${ola}\n\n` +
      `Mãos à obra! A equipe já está trabalhando no seu chamado. 🔨\n\n` +
      `📋 Protocolo: *#${protocolo}*\n` +
      `🟠 Status: *Em execução*\n` +
      responsavel +
      `\nAcompanhe em tempo real:\n${link}\n\n` +
      RODAPE
    )
  }

  if (incidente.status === 'RESOLVIDO') {
    const user = chamado.usuarios

    let gamificacao = ''
    if (user) {
      const total = user.total_resolvidos
      const pluralText = total === 1 ? '*1 problema*' : `*${total} problemas*`
      gamificacao = `Você já ajudou a resolver ${pluralText} na sua cidade. 💪\n`

      // Identifica transições de nível com base no total atualizado
      if (total === 3) {
        gamificacao += `🏅 Parabéns — você subiu para *Fiscal da Cidade*!\n`
      } else if (total === 10) {
        gamificacao += `🏆 Parabéns — você subiu para *Guardião da Cidade*!\n`
      }

      gamificacao += `\n`
    }

    return (
      `${ola}\n\n` +
      `Seu chamado foi resolvido! ✅\n\n` +
      `📋 Protocolo: *#${protocolo}*\n` +
      `🟢 Status: *Resolvido*\n\n` +
      gamificacao +
      `Confira o resultado:\n${link}\n\n` +
      RODAPE
    )
  }

  return (
    `${ola}\n\n` +
    `Seu chamado teve uma atualização.\n\n` +
    `📋 Protocolo: *#${protocolo}*\n` +
    `🔔 Status: *Atualizado*\n\n` +
    `Acompanhe em tempo real:\n${link}\n\n` +
    RODAPE
  )
}

export function calcularProximoRetry(tentativas: number): number {
  return Math.pow(2, tentativas) * 5
}

export function hexToBytes(signature: string): Uint8Array<ArrayBuffer> | null {
  if (signature.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(signature)) {
    return null
  }

  return Uint8Array.from(
    signature.match(/.{2}/g)?.map((byte) => parseInt(byte, 16)) ?? [],
  )
}

export function getBearerToken(authorization: string | null): string | null {
  const match = authorization?.match(/^bearer\s+(.+)$/i)
  return match?.[1] ?? null
}

export function requireEnv(
  name: string,
  env: Record<string, string | undefined>,
): string | null {
  const value = env[name]
  return value && value.length > 0 ? value : null
}

export function isWebhookSecretValid(
  headers: Headers,
  secret: string,
): boolean {
  const provided =
    headers.get('x-webhook-secret') ?? headers.get('x-supabase-signature')

  return provided === secret
}
