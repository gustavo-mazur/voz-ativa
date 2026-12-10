import { ChakraProvider } from '@chakra-ui/react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PerfilPage from '../../pages/perfil'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { theme } from '@/theme'

vi.mock('next/router', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/stores/authStore', () => ({ useAuthStore: vi.fn() }))
vi.mock('@/lib/supabase', () => ({
  supabase: { from: vi.fn() },
}))

const { mockToast } = vi.hoisted(() => ({
  mockToast: vi.fn(),
}))

vi.mock('@chakra-ui/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@chakra-ui/react')>()
  return {
    ...actual,
    useToast: () => mockToast,
  }
})

const perfilBase = {
  id: 'user-1',
  municipio_id: 'mun-1',
  telefone: '+5545999110001',
  nickname: 'joao_123',
  consentimento_lgpd: true,
  consentimento_at: null,
  nivel: 'OBSERVADOR' as const,
  total_chamados: 2,
  total_resolvidos: 0,
  criado_em: '2026-01-01',
}

const fetchPerfilMock = vi.fn()

function renderPerfil() {
  return render(
    <ChakraProvider theme={theme}>
      <PerfilPage />
    </ChakraProvider>,
  )
}

describe('PerfilPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useAuthStore).mockReturnValue({
      perfil: perfilBase,
      loading: false,
      signOut: vi.fn(),
      fetchPerfil: fetchPerfilMock,
    } as never)
  })

  it('persiste apelido e telefone ao salvar', async () => {
    const eqMock = vi.fn().mockResolvedValue({ error: null })
    const updateMock = vi.fn(() => ({ eq: eqMock }))
    vi.mocked(supabase.from).mockReturnValue({ update: updateMock } as never)

    renderPerfil()
    fireEvent.click(screen.getByRole('button', { name: 'Editar dados' }))
    fireEvent.change(screen.getByLabelText(/Apelido/), {
      target: { value: 'joao_novo' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }))

    await waitFor(() => {
      expect(supabase.from).toHaveBeenCalledWith('usuarios')
      expect(updateMock).toHaveBeenCalledWith({
        nickname: 'joao_novo',
        telefone: '+5545999110001',
      })
      expect(eqMock).toHaveBeenCalledWith('id', 'user-1')
    })
    expect(fetchPerfilMock).toHaveBeenCalled()
  })

  it('mostra erro de validacao se o apelido for curto e nao chama a API', async () => {
    const eqMock = vi.fn().mockResolvedValue({ error: null })
    const updateMock = vi.fn(() => ({ eq: eqMock }))
    vi.mocked(supabase.from).mockReturnValue({ update: updateMock } as never)

    renderPerfil()
    fireEvent.click(screen.getByRole('button', { name: 'Editar dados' }))
    fireEvent.change(screen.getByLabelText(/Apelido/), {
      target: { value: 'jo' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }))

    await waitFor(() => {
      expect(
        screen.getByText('Nickname deve ter no mínimo 3 caracteres'),
      ).toBeInTheDocument()
    })

    expect(supabase.from).not.toHaveBeenCalled()
  })

  it('exibe as estatisticas de chamados e resolvidos', () => {
    renderPerfil()
    expect(screen.getByText('Chamados')).toBeInTheDocument()
    expect(screen.getByText('Resolvidos')).toBeInTheDocument()
  })

  it('renderiza a acao de sair da conta', () => {
    renderPerfil()
    expect(screen.getByRole('button', { name: 'Sair da conta' })).toBeInTheDocument()
  })

  it('mostra toast de erro quando a atualizacao no banco de dados falha', async () => {
    const eqMock = vi
      .fn()
      .mockResolvedValue({ error: { message: 'Erro no banco' } })
    const updateMock = vi.fn(() => ({ eq: eqMock }))
    vi.mocked(supabase.from).mockReturnValue({ update: updateMock } as never)

    renderPerfil()
    fireEvent.click(screen.getByRole('button', { name: 'Editar dados' }))
    fireEvent.change(screen.getByLabelText(/Apelido/), {
      target: { value: 'joao_novo' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }))

    await waitFor(() => {
      expect(supabase.from).toHaveBeenCalledWith('usuarios')
      expect(mockToast).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Erro ao salvar',
          description: 'Erro no banco',
          status: 'error',
        }),
      )
    })
    expect(fetchPerfilMock).not.toHaveBeenCalled()
  })
})
