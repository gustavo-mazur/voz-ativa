import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useOutboxSync } from './useOutboxSync'

// ── Mocks ──────────────────────────────────────────────────────────

const mockToast = vi.fn()
vi.mock('@chakra-ui/react', () => ({
  useToast: () => mockToast,
}))

// Referência mutável para controlar user/perfil por teste
const authState = { user: { id: 'user-1' } as any, perfil: { municipio_id: 'mun-1' } as any }
vi.mock('@/stores/authStore', () => ({
  useAuthStore: (selector: (s: any) => any) => selector(authState),
}))

const mockUpload = vi.fn()
vi.mock('@/hooks/usePhotoUpload', () => ({
  usePhotoUpload: () => ({ upload: mockUpload, uploading: false, error: null }),
}))

const mockListarPendentes = vi.fn()
const mockRemoverPendente = vi.fn()
vi.mock('@/lib/outbox', () => ({
  listarPendentes: (...args: unknown[]) => mockListarPendentes(...args),
  removerPendente: (...args: unknown[]) => mockRemoverPendente(...args),
}))

const mockEnviarChamado = vi.fn()
vi.mock('@/lib/chamado-envio', () => ({
  enviarChamado: (...args: unknown[]) => mockEnviarChamado(...args),
}))

function makePendente(id = 'p-1', titulo = 'Buraco na rua') {
  return {
    id,
    criadoEm: Date.now(),
    foto: new Blob([new Uint8Array(10)], { type: 'image/jpeg' }),
    fotoNome: 'foto.jpg',
    fotoTipo: 'image/jpeg',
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

// ── Testes ──────────────────────────────────────────────────────────

describe('useOutboxSync', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    mockToast.mockReset()
    mockUpload.mockReset()
    mockListarPendentes.mockReset()
    mockRemoverPendente.mockReset()
    mockEnviarChamado.mockReset()

    // Reset auth state
    authState.user = { id: 'user-1' }
    authState.perfil = { municipio_id: 'mun-1' }

    mockUpload.mockResolvedValue({ secureUrl: 'https://res.cloudinary.com/x/foto.jpg', publicId: 'chamados/abc' })
    mockListarPendentes.mockResolvedValue({ pendentes: [], expirados: 0 })
    mockRemoverPendente.mockResolvedValue(undefined)
    mockEnviarChamado.mockResolvedValue({ protocolo: 'SH-2026-0001' })
    Object.defineProperty(navigator, 'onLine', { value: true, writable: true, configurable: true })
  })

  it('sincroniza pendentes quando user e perfil estao prontos', async () => {
    const item = makePendente()
    mockListarPendentes.mockResolvedValue({ pendentes: [item], expirados: 0 })

    await act(async () => {
      renderHook(() => useOutboxSync())
    })

    expect(mockEnviarChamado).toHaveBeenCalledOnce()
    expect(mockRemoverPendente).toHaveBeenCalledWith(item.id)
    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Chamado SH-2026-0001 enviado!' }),
    )
  })

  it('nao sincroniza se user esta ausente', async () => {
    authState.user = null

    await act(async () => {
      renderHook(() => useOutboxSync())
    })

    expect(mockListarPendentes).not.toHaveBeenCalled()
  })

  it('nao sincroniza se perfil esta ausente', async () => {
    authState.perfil = null

    await act(async () => {
      renderHook(() => useOutboxSync())
    })

    expect(mockListarPendentes).not.toHaveBeenCalled()
  })

  it('nao sincroniza se offline', async () => {
    Object.defineProperty(navigator, 'onLine', { value: false, writable: true, configurable: true })

    await act(async () => {
      renderHook(() => useOutboxSync())
    })

    expect(mockListarPendentes).not.toHaveBeenCalled()
  })

  it('para no primeiro erro e nao remove o item', async () => {
    const item = makePendente()
    mockListarPendentes.mockResolvedValue({ pendentes: [item], expirados: 0 })
    mockEnviarChamado.mockRejectedValue(new Error('falha'))

    await act(async () => {
      renderHook(() => useOutboxSync())
    })

    expect(mockRemoverPendente).not.toHaveBeenCalled()
  })

  it('avisa sobre expirados descartados via toast', async () => {
    mockListarPendentes.mockResolvedValue({ pendentes: [], expirados: 2 })

    await act(async () => {
      renderHook(() => useOutboxSync())
    })

    expect(mockToast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: '2 chamados expirados descartados',
        status: 'info',
      }),
    )
  })
})
