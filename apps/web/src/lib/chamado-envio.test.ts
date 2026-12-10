import { describe, it, expect, vi, beforeEach } from 'vitest'
import { enviarChamado, type OpcoesEnviarChamado } from './chamado-envio'

// Mock do módulo supabase — intercepta rpc e from().insert()
const mockRpc = vi.fn()
const mockInsert = vi.fn()
vi.mock('@/lib/supabase', () => ({
  supabase: {
    rpc: (...args: unknown[]) => mockRpc(...args),
    from: () => ({ insert: (...args: unknown[]) => mockInsert(...args) }),
  },
}))

// Mock do env
vi.mock('@/env', () => ({
  env: { NEXT_PUBLIC_MUNICIPIO_SLUG: 'santahelena' },
}))

// Mock do deleteCloudinaryAsset — rastreia chamadas de cleanup
const mockDeleteAsset = vi.fn()
vi.mock('@/lib/cloudinary', () => ({
  deleteCloudinaryAsset: (...args: unknown[]) => mockDeleteAsset(...args),
}))

function makeOpcoes(overrides?: Partial<OpcoesEnviarChamado>): OpcoesEnviarChamado {
  return {
    foto: new File([new Uint8Array(10)], 'foto.jpg', { type: 'image/jpeg' }),
    dados: {
      categoriaId: 'cat-1',
      titulo: 'Buraco na rua',
      descricao: null,
      endereco: null,
      lat: -25.4,
      lng: -49.2,
    },
    upload: vi.fn().mockResolvedValue({ secureUrl: 'https://res.cloudinary.com/x/foto.jpg', publicId: 'chamados/abc' }),
    userId: 'user-1',
    municipioId: 'mun-1',
    ...overrides,
  }
}

describe('enviarChamado', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    mockRpc.mockReset()
    mockInsert.mockReset()
    mockDeleteAsset.mockReset()
    mockRpc.mockResolvedValue({ data: 'SH-2026-0001', error: null })
    mockInsert.mockResolvedValue({ error: null })
    mockDeleteAsset.mockResolvedValue(undefined)
  })

  it('envia com sucesso e retorna protocolo', async () => {
    const opcoes = makeOpcoes()
    const resultado = await enviarChamado(opcoes)

    expect(opcoes.upload).toHaveBeenCalledWith(opcoes.foto)
    expect(mockRpc).toHaveBeenCalledWith('gerar_proximo_protocolo', { p_municipio_slug: 'santahelena' })
    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        protocolo: 'SH-2026-0001',
        municipio_id: 'mun-1',
        usuario_id: 'user-1',
        categoria_id: 'cat-1',
        titulo: 'Buraco na rua',
        status: 'ABERTO',
      }),
    )
    expect(resultado.protocolo).toBe('SH-2026-0001')
    // Não deve limpar asset quando deu tudo certo
    expect(mockDeleteAsset).not.toHaveBeenCalled()
  })

  it('limpa asset orfao quando a RPC de protocolo falha', async () => {
    mockRpc.mockResolvedValue({ data: null, error: { message: 'banco fora' } })

    await expect(enviarChamado(makeOpcoes())).rejects.toEqual({ message: 'banco fora' })
    expect(mockDeleteAsset).toHaveBeenCalledWith('chamados/abc')
  })

  it('limpa asset orfao quando o insert falha', async () => {
    mockInsert.mockResolvedValue({ error: { message: 'constraint violada' } })

    await expect(enviarChamado(makeOpcoes())).rejects.toEqual({ message: 'constraint violada' })
    expect(mockDeleteAsset).toHaveBeenCalledWith('chamados/abc')
  })

  it('nao tenta limpar asset se o upload falhou', async () => {
    const upload = vi.fn().mockRejectedValue(new Error('rede'))
    await expect(enviarChamado(makeOpcoes({ upload }))).rejects.toThrow('rede')
    expect(mockDeleteAsset).not.toHaveBeenCalled()
  })
})
