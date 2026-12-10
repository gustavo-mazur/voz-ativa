import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  salvarPendente,
  listarPendentes,
  removerPendente,
  contarPendentes,
  OutboxCheioError,
  MAX_PENDENTES,
  EXPIRA_MS,
} from './outbox'

function makeEntrada(titulo = 'Buraco na rua') {
  return {
    foto: new File([new Uint8Array(10)], 'foto.jpg', { type: 'image/jpeg' }),
    dados: {
      categoriaId: 'cat-1',
      titulo,
      descricao: null,
      endereco: null,
      lat: -25.4,
      lng: -49.2,
    },
  }
}

describe('outbox', () => {
  beforeEach(() => {
    // Banco limpo por teste
    indexedDB = new IDBFactory()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  // fake-indexeddb usa timers de verdade; congelar o relógio com fakeTimers
  // travaria as transações. Mockamos só o Date.now.
  function setAgora(ms: number) {
    vi.spyOn(Date, 'now').mockReturnValue(ms)
  }

  it('salva e lista um chamado pendente', async () => {
    await salvarPendente(makeEntrada())

    const { pendentes, expirados } = await listarPendentes()

    expect(pendentes).toHaveLength(1)
    expect(expirados).toBe(0)
    expect(pendentes[0]?.dados.titulo).toBe('Buraco na rua')
    expect(pendentes[0]?.fotoNome).toBe('foto.jpg')
  })

  it('lista em ordem de criação (mais antigo primeiro)', async () => {
    setAgora(1_000_000)
    await salvarPendente(makeEntrada('primeiro'))
    setAgora(2_000_000)
    await salvarPendente(makeEntrada('segundo'))

    const { pendentes } = await listarPendentes()

    expect(pendentes.map((p) => p.dados.titulo)).toEqual(['primeiro', 'segundo'])
  })

  it('recusa o item além do limite com OutboxCheioError', async () => {
    for (let i = 0; i < MAX_PENDENTES; i++) {
      await salvarPendente(makeEntrada(`chamado ${i}`))
    }

    await expect(salvarPendente(makeEntrada('excedente'))).rejects.toBeInstanceOf(
      OutboxCheioError,
    )
    expect(await contarPendentes()).toBe(MAX_PENDENTES)
  })

  it('descarta pendentes com mais de 7 dias e informa quantos', async () => {
    setAgora(1_000_000)
    await salvarPendente(makeEntrada('velho'))

    setAgora(1_000_000 + EXPIRA_MS + 1)
    await salvarPendente(makeEntrada('novo'))

    const { pendentes, expirados } = await listarPendentes()

    expect(expirados).toBe(1)
    expect(pendentes.map((p) => p.dados.titulo)).toEqual(['novo'])
    // Expirado saiu do banco de verdade, não só da listagem
    expect(await contarPendentes()).toBe(1)
  })

  it('remove um pendente por id', async () => {
    const item = await salvarPendente(makeEntrada())

    await removerPendente(item.id)

    expect(await contarPendentes()).toBe(0)
  })
})
