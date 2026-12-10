import { assertEquals } from 'https://deno.land/std@0.177.0/testing/asserts.ts'
import {
  montarMensagem,
  calcularProximoRetry,
  hexToBytes,
  getBearerToken,
  requireEnv,
  isWebhookSecretValid,
} from './lib.ts'

const LINK = 'https://urbana-app.vercel.app/chamado/SHL-2026-0008'
const RODAPE = '_Voz Ativa — sua cidade, sua voz._'

Deno.test('montarMensagem para EM_ANALISE (chamado em análise)', () => {
  const chamado = {
    protocolo: 'SHL-2026-0008',
    usuarios: { nickname: 'João', nivel: 'OBSERVADOR', total_resolvidos: 0 },
  }
  const incidente = { status: 'EM_ANALISE' }
  const result = montarMensagem(chamado, incidente)
  const expected =
    `Olá, *João*! 👋\n\n` +
    `Boas notícias: a equipe da prefeitura já está avaliando o seu chamado.\n\n` +
    `📋 Protocolo: *#SHL-2026-0008*\n` +
    `🔍 Status: *Em análise*\n\n` +
    `Acompanhe em tempo real:\n${LINK}\n\n` +
    RODAPE
  assertEquals(result, expected)
})

Deno.test('montarMensagem para chamado ABERTO (confirmação inicial)', () => {
  const chamado = {
    protocolo: 'SHL-2026-0008',
    usuarios: { nickname: 'João', nivel: 'OBSERVADOR', total_resolvidos: 0 },
  }
  const incidente = { status: 'ABERTO' }
  const result = montarMensagem(chamado, incidente)
  const expected =
    `Olá, *João*! 👋\n\n` +
    `Recebemos o seu chamado e ele já está com a prefeitura. 🎉\n\n` +
    `📋 Protocolo: *#SHL-2026-0008*\n` +
    `🟢 Status: *Aberto*\n\n` +
    `Acompanhe em tempo real:\n${LINK}\n\n` +
    RODAPE
  assertEquals(result, expected)
})

Deno.test('montarMensagem sem nickname usa saudação genérica', () => {
  const chamado = { protocolo: 'SHL-2026-0008' }
  const incidente = { status: 'ABERTO' }
  const result = montarMensagem(chamado, incidente)
  const expected =
    `Olá! 👋\n\n` +
    `Recebemos o seu chamado e ele já está com a prefeitura. 🎉\n\n` +
    `📋 Protocolo: *#SHL-2026-0008*\n` +
    `🟢 Status: *Aberto*\n\n` +
    `Acompanhe em tempo real:\n${LINK}\n\n` +
    RODAPE
  assertEquals(result, expected)
})

Deno.test('montarMensagem para EM_EXECUCAO', () => {
  const chamado = {
    protocolo: 'SHL-2026-0008',
    usuarios: { nickname: 'João', nivel: 'OBSERVADOR', total_resolvidos: 0 },
  }
  const incidente = { status: 'EM_EXECUCAO', secretaria: 'Sec. de Obras' }
  const result = montarMensagem(chamado, incidente)
  const expected =
    `Olá, *João*! 👋\n\n` +
    `Mãos à obra! A equipe já está trabalhando no seu chamado. 🔨\n\n` +
    `📋 Protocolo: *#SHL-2026-0008*\n` +
    `🟠 Status: *Em execução*\n` +
    `🏛️ Responsável: *Sec. de Obras*\n\n` +
    `Acompanhe em tempo real:\n${LINK}\n\n` +
    RODAPE
  assertEquals(result, expected)
})

Deno.test('montarMensagem para EM_EXECUCAO sem secretaria omite a linha', () => {
  const chamado = {
    protocolo: 'SHL-2026-0008',
    usuarios: { nickname: 'João', nivel: 'OBSERVADOR', total_resolvidos: 0 },
  }
  const incidente = { status: 'EM_EXECUCAO' }
  const result = montarMensagem(chamado, incidente)
  const expected =
    `Olá, *João*! 👋\n\n` +
    `Mãos à obra! A equipe já está trabalhando no seu chamado. 🔨\n\n` +
    `📋 Protocolo: *#SHL-2026-0008*\n` +
    `🟠 Status: *Em execução*\n\n` +
    `Acompanhe em tempo real:\n${LINK}\n\n` +
    RODAPE
  assertEquals(result, expected)
})

Deno.test('montarMensagem RESOLVIDO sem usuario associado', () => {
  const chamado = { protocolo: 'SHL-2026-0008' }
  const incidente = { status: 'RESOLVIDO' }
  const result = montarMensagem(chamado, incidente)
  const expected =
    `Olá! 👋\n\n` +
    `Seu chamado foi resolvido! ✅\n\n` +
    `📋 Protocolo: *#SHL-2026-0008*\n` +
    `🟢 Status: *Resolvido*\n\n` +
    `Confira o resultado:\n${LINK}\n\n` +
    RODAPE
  assertEquals(result, expected)
})

Deno.test('montarMensagem RESOLVIDO com 1 problema (singular)', () => {
  const chamado = {
    protocolo: 'SHL-2026-0008',
    usuarios: { nickname: 'João', nivel: 'OBSERVADOR', total_resolvidos: 1 },
  }
  const incidente = { status: 'RESOLVIDO' }
  const result = montarMensagem(chamado, incidente)
  const expected =
    `Olá, *João*! 👋\n\n` +
    `Seu chamado foi resolvido! ✅\n\n` +
    `📋 Protocolo: *#SHL-2026-0008*\n` +
    `🟢 Status: *Resolvido*\n\n` +
    `Você já ajudou a resolver *1 problema* na sua cidade. 💪\n\n` +
    `Confira o resultado:\n${LINK}\n\n` +
    RODAPE
  assertEquals(result, expected)
})

Deno.test('montarMensagem RESOLVIDO subindo para FISCAL (3 resolvidos)', () => {
  const chamado = {
    protocolo: 'SHL-2026-0008',
    usuarios: { nickname: 'João', nivel: 'FISCAL', total_resolvidos: 3 },
  }
  const incidente = { status: 'RESOLVIDO' }
  const result = montarMensagem(chamado, incidente)
  const expected =
    `Olá, *João*! 👋\n\n` +
    `Seu chamado foi resolvido! ✅\n\n` +
    `📋 Protocolo: *#SHL-2026-0008*\n` +
    `🟢 Status: *Resolvido*\n\n` +
    `Você já ajudou a resolver *3 problemas* na sua cidade. 💪\n` +
    `🏅 Parabéns — você subiu para *Fiscal da Cidade*!\n\n` +
    `Confira o resultado:\n${LINK}\n\n` +
    RODAPE
  assertEquals(result, expected)
})

Deno.test('montarMensagem RESOLVIDO FISCAL sem subida (5 resolvidos)', () => {
  const chamado = {
    protocolo: 'SHL-2026-0008',
    usuarios: { nickname: 'João', nivel: 'FISCAL', total_resolvidos: 5 },
  }
  const incidente = { status: 'RESOLVIDO' }
  const result = montarMensagem(chamado, incidente)
  const expected =
    `Olá, *João*! 👋\n\n` +
    `Seu chamado foi resolvido! ✅\n\n` +
    `📋 Protocolo: *#SHL-2026-0008*\n` +
    `🟢 Status: *Resolvido*\n\n` +
    `Você já ajudou a resolver *5 problemas* na sua cidade. 💪\n\n` +
    `Confira o resultado:\n${LINK}\n\n` +
    RODAPE
  assertEquals(result, expected)
})

Deno.test(
  'montarMensagem RESOLVIDO subindo para GUARDIAO (10 resolvidos)',
  () => {
    const chamado = {
      protocolo: 'SHL-2026-0008',
      usuarios: { nickname: 'João', nivel: 'GUARDIAO', total_resolvidos: 10 },
    }
    const incidente = { status: 'RESOLVIDO' }
    const result = montarMensagem(chamado, incidente)
    const expected =
      `Olá, *João*! 👋\n\n` +
      `Seu chamado foi resolvido! ✅\n\n` +
      `📋 Protocolo: *#SHL-2026-0008*\n` +
      `🟢 Status: *Resolvido*\n\n` +
      `Você já ajudou a resolver *10 problemas* na sua cidade. 💪\n` +
      `🏆 Parabéns — você subiu para *Guardião da Cidade*!\n\n` +
      `Confira o resultado:\n${LINK}\n\n` +
      RODAPE
    assertEquals(result, expected)
  },
)

Deno.test('montarMensagem status desconhecido usa mensagem genérica', () => {
  const chamado = {
    protocolo: 'SHL-2026-0008',
    usuarios: { nickname: 'João', nivel: 'OBSERVADOR', total_resolvidos: 0 },
  }
  const incidente = { status: 'CANCELADO' }
  const result = montarMensagem(chamado, incidente)
  const expected =
    `Olá, *João*! 👋\n\n` +
    `Seu chamado teve uma atualização.\n\n` +
    `📋 Protocolo: *#SHL-2026-0008*\n` +
    `🔔 Status: *Atualizado*\n\n` +
    `Acompanhe em tempo real:\n${LINK}\n\n` +
    RODAPE
  assertEquals(result, expected)
})

Deno.test(
  'calcularProximoRetry calcula o backoff exponencial corretamente',
  () => {
    assertEquals(calcularProximoRetry(0), 5)
    assertEquals(calcularProximoRetry(1), 10)
    assertEquals(calcularProximoRetry(2), 20)
    assertEquals(calcularProximoRetry(3), 40)
    assertEquals(calcularProximoRetry(4), 80)
  },
)

Deno.test('hexToBytes converte assinatura hexadecimal valida em bytes', () => {
  assertEquals(hexToBytes('00ff10'), new Uint8Array([0, 255, 16]))
  assertEquals(hexToBytes('A1b2'), new Uint8Array([161, 178]))
})

Deno.test(
  'hexToBytes rejeita assinatura com tamanho impar ou caracteres invalidos',
  () => {
    assertEquals(hexToBytes('abc'), null)
    assertEquals(hexToBytes('zz'), null)
    assertEquals(hexToBytes('12-4'), null)
  },
)

Deno.test('getBearerToken extrai token bearer do header Authorization', () => {
  assertEquals(getBearerToken('Bearer token-123'), 'token-123')
  assertEquals(getBearerToken('bearer token-123'), 'token-123')
  assertEquals(getBearerToken('Basic token-123'), null)
  assertEquals(getBearerToken(null), null)
})

Deno.test('requireEnv retorna valor configurado e falha quando ausente', () => {
  assertEquals(requireEnv('TOKEN', { TOKEN: 'abc' }), 'abc')
  assertEquals(requireEnv('TOKEN', { TOKEN: '' }), null)
  assertEquals(requireEnv('TOKEN', {}), null)
})

Deno.test('isWebhookSecretValid aceita x-webhook-secret estatico', () => {
  assertEquals(
    isWebhookSecretValid(
      new Headers({ 'x-webhook-secret': 'secret-123' }),
      'secret-123',
    ),
    true,
  )
})

Deno.test(
  'isWebhookSecretValid aceita x-supabase-signature legado estatico',
  () => {
    assertEquals(
      isWebhookSecretValid(
        new Headers({ 'x-supabase-signature': 'secret-123' }),
        'secret-123',
      ),
      true,
    )
  },
)

Deno.test('isWebhookSecretValid rejeita segredo ausente ou incorreto', () => {
  assertEquals(isWebhookSecretValid(new Headers(), 'secret-123'), false)
  assertEquals(
    isWebhookSecretValid(
      new Headers({ 'x-webhook-secret': 'wrong' }),
      'secret-123',
    ),
    false,
  )
})
