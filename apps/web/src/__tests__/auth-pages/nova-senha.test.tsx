import { ChakraProvider } from '@chakra-ui/react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import NovaSenhaPage from '../../pages/nova-senha'
import { supabase } from '@/lib/supabase'
import { theme } from '@/theme'

const pushMock = vi.fn()

vi.mock('next/router', () => ({
  useRouter: () => ({
    push: pushMock,
    query: {},
    pathname: '/nova-senha',
  }),
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      updateUser: vi.fn(),
      signOut: vi.fn(),
    },
  },
}))

function renderPage() {
  return render(
    <ChakraProvider theme={theme}>
      <NovaSenhaPage />
    </ChakraProvider>,
  )
}

describe('NovaSenhaPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('atualiza a senha, encerra sessao e redireciona para login', async () => {
    vi.mocked(supabase.auth.updateUser).mockResolvedValue({ data: {}, error: null } as never)
    vi.mocked(supabase.auth.signOut).mockResolvedValue({ error: null } as never)

    renderPage()
    fireEvent.change(screen.getByLabelText(/Nova senha/), { target: { value: 'Senha123!' } })
    fireEvent.change(screen.getByLabelText(/Confirmar nova senha/), { target: { value: 'Senha123!' } })
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar senha' }))

    await waitFor(() => expect(supabase.auth.updateUser).toHaveBeenCalledWith({ password: 'Senha123!' }))
    expect(supabase.auth.signOut).toHaveBeenCalled()
    expect(pushMock).toHaveBeenCalledWith('/login?senha_atualizada=1')
  })

  it('mostra erro quando updateUser falha', async () => {
    vi.mocked(supabase.auth.updateUser).mockResolvedValue({ data: {}, error: { message: 'expired' } } as never)
    renderPage()

    fireEvent.change(screen.getByLabelText(/Nova senha/), { target: { value: 'Senha123!' } })
    fireEvent.change(screen.getByLabelText(/Confirmar nova senha/), { target: { value: 'Senha123!' } })
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar senha' }))

    expect(await screen.findByText('Não foi possível atualizar sua senha. Solicite um novo link de recuperação.')).toBeInTheDocument()
    expect(pushMock).not.toHaveBeenCalled()
  })
})
