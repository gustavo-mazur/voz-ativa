import { describe, it, expect, vi, beforeEach } from 'vitest'
import { geocodeAddress } from './geocoding'

describe('geocodeAddress', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('monta a query com o municipio recebido (nao Santa Helena fixo)', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      json: async () => [{ lat: '-24.7', lon: '-53.7' }],
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await geocodeAddress('Rua das Flores 100', { nome: 'Toledo', estado: 'PR' })

    const calledUrl = String(fetchMock.mock.calls[0]?.[0])
    expect(decodeURIComponent(calledUrl)).toContain('Rua das Flores 100, Toledo, PR, Brasil')
    expect(result).toEqual({ lat: -24.7, lng: -53.7 })
  })

  it('retorna null para endereco vazio', async () => {
    expect(await geocodeAddress('', { nome: 'Toledo', estado: 'PR' })).toBeNull()
  })

  it('retorna null quando API retorna array vazio', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      json: async () => [],
    }))
    const result = await geocodeAddress('Rua Desconhecida', { nome: 'Toledo', estado: 'PR' })
    expect(result).toBeNull()
  })
})
