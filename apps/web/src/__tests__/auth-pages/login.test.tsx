import { ChakraProvider } from '@chakra-ui/react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import LoginPage from '../../pages/login'
import { supabase } from '@/lib/supabase'
import { theme } from '@/theme'

const pushMock = vi.fn()
const queryMock: Record<string, string | string[] | undefined> = {}
const assignMock = vi.fn()

vi.mock('next/router', () => ({
  useRouter: () => ({
    push: pushMock,
    replace: pushMock,
    query: queryMock,
    pathname: '/login',
  }),
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      signInWithPassword: vi.fn(),
    },
  },
}))

Object.defineProperty(window, 'location', {
  value: { assign: assignMock },
  writable: true,
})

function renderLogin() {
  return render(
    <ChakraProvider theme={theme}>
      <LoginPage />
    </ChakraProvider>,
  )
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    delete queryMock.redirect
    delete queryMock.senha_atualizada
  })

  it('entra com email e senha e redireciona', async () => {
    vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({ data: {}, error: null } as never)
    renderLogin()

    fireEvent.change(screen.getByLabelText(/E-mail/), { target: { value: 'ana@dev.urbana.app' } })
    fireEvent.change(screen.getByLabelText(/Senha/), { target: { value: 'Senha123!' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    await waitFor(() => {
      expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
        email: 'ana@dev.urbana.app',
        password: 'Senha123!',
      })
    })
    await waitFor(() => expect(assignMock).toHaveBeenCalledWith('/'))
  })

  it('respeita redirect da query string', async () => {
    queryMock.redirect = '/novo-chamado'
    vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({ data: {}, error: null } as never)
    renderLogin()

    fireEvent.change(screen.getByLabelText(/E-mail/), { target: { value: 'ana@dev.urbana.app' } })
    fireEvent.change(screen.getByLabelText(/Senha/), { target: { value: 'Senha123!' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    await waitFor(() => expect(assignMock).toHaveBeenCalledWith('/novo-chamado'))
  })

  it('ignora redirect externo da query string', async () => {
    queryMock.redirect = 'https://site-malicioso.example'
    vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({ data: {}, error: null } as never)
    renderLogin()

    fireEvent.change(screen.getByLabelText(/E-mail/), { target: { value: 'ana@dev.urbana.app' } })
    fireEvent.change(screen.getByLabelText(/Senha/), { target: { value: 'Senha123!' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    await waitFor(() => expect(assignMock).toHaveBeenCalledWith('/'))
  })

  it('ignora redirect protocol-relative da query string', async () => {
    queryMock.redirect = '//site-malicioso.example'
    vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({ data: {}, error: null } as never)
    renderLogin()

    fireEvent.change(screen.getByLabelText(/E-mail/), { target: { value: 'ana@dev.urbana.app' } })
    fireEvent.change(screen.getByLabelText(/Senha/), { target: { value: 'Senha123!' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    await waitFor(() => expect(assignMock).toHaveBeenCalledWith('/'))
  })

  it('mostra erro generico para credenciais invalidas', async () => {
    vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({
      data: {},
      error: { message: 'Invalid login credentials' },
    } as never)
    renderLogin()

    fireEvent.change(screen.getByLabelText(/E-mail/), { target: { value: 'ana@dev.urbana.app' } })
    fireEvent.change(screen.getByLabelText(/Senha/), { target: { value: 'errada' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByText('E-mail ou senha inválidos.')).toBeInTheDocument()
    expect(assignMock).not.toHaveBeenCalled()
  })

  it('mostra aviso quando senha foi atualizada', () => {
    queryMock.senha_atualizada = '1'
    renderLogin()
    expect(screen.getByText('Senha atualizada. Entre com sua nova senha.')).toBeInTheDocument()
  })
})
