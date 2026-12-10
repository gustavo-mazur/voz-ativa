import { ChakraProvider } from '@chakra-ui/react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CadastroPage from '../../pages/cadastro'
import { supabase } from '@/lib/supabase'
import { theme } from '@/theme'

const pushMock = vi.fn()
const queryMock: Record<string, string | string[] | undefined> = {}

vi.mock('next/router', () => ({
  useRouter: () => ({
    push: pushMock,
    replace: pushMock,
    query: queryMock,
    pathname: '/cadastro',
  }),
}))

vi.mock('@/env', () => ({
  env: {
    NEXT_PUBLIC_MUNICIPIO_SLUG: 'toledo',
  },
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      signUp: vi.fn(),
    },
  },
}))

function renderCadastro() {
  return render(
    <ChakraProvider theme={theme}>
      <CadastroPage />
    </ChakraProvider>,
  )
}

// O cadastro é um wizard em 3 passos: credenciais → identidade → consentimento.
// Cada "Continuar" valida o passo atual antes de avançar.
async function avancarCredenciais() {
  fireEvent.change(screen.getByLabelText(/E-mail/), { target: { value: 'ana@dev.urbana.app' } })
  fireEvent.change(screen.getByLabelText(/^Senha/), { target: { value: 'Senha123!' } })
  fireEvent.change(screen.getByLabelText(/Confirmar senha/), { target: { value: 'Senha123!' } })
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
  await screen.findByLabelText(/Como você quer ser chamado/)
}

async function avancarIdentidade() {
  fireEvent.change(screen.getByLabelText(/Como você quer ser chamado/), { target: { value: 'ana_123' } })
  fireEvent.change(screen.getByLabelText(/Telefone \(WhatsApp\)/), { target: { value: '(45) 99911-0001' } })
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
  await screen.findByRole('checkbox')
}

function submeterConsentimento() {
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }))
}

async function preencherESubmeter() {
  await avancarCredenciais()
  await avancarIdentidade()
  submeterConsentimento()
}

describe('CadastroPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    delete queryMock.redirect
    // O wizard persiste rascunho em localStorage; limpa para isolar os testes
    window.localStorage.clear()
  })

  it('cria conta com email e senha e mostra o passo de sucesso', async () => {
    vi.mocked(supabase.auth.signUp).mockResolvedValue({
      data: { session: { access_token: 'token' } },
      error: null,
    } as never)
    renderCadastro()

    await preencherESubmeter()

    await waitFor(() => {
      expect(supabase.auth.signUp).toHaveBeenCalledWith({
        email: 'ana@dev.urbana.app',
        password: 'Senha123!',
        options: {
          data: {
            nickname: 'ana_123',
            telefone: '+5545999110001',
            municipio_slug: 'toledo',
          },
        },
      })
    })

    // Sem redirect na query, o CTA do sucesso aponta para o novo chamado
    const cta = await screen.findByRole('link', { name: 'Reportar meu primeiro problema' })
    expect(cta).toHaveAttribute('href', '/novo-chamado')
    expect(screen.getByText('Bem-vindo, ana_123!')).toBeInTheDocument()
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('respeita redirect da query string no CTA de sucesso', async () => {
    queryMock.redirect = '/novo-chamado'
    vi.mocked(supabase.auth.signUp).mockResolvedValue({
      data: { session: { access_token: 'token' } },
      error: null,
    } as never)
    renderCadastro()

    await preencherESubmeter()

    const cta = await screen.findByRole('link', { name: 'Reportar meu primeiro problema' })
    expect(cta).toHaveAttribute('href', '/novo-chamado')
  })

  it('ignora redirect externo da query string', async () => {
    queryMock.redirect = 'https://site-malicioso.example'
    vi.mocked(supabase.auth.signUp).mockResolvedValue({
      data: { session: { access_token: 'token' } },
      error: null,
    } as never)
    renderCadastro()

    await preencherESubmeter()

    const cta = await screen.findByRole('link', { name: 'Reportar meu primeiro problema' })
    expect(cta).toHaveAttribute('href', '/novo-chamado')
  })

  it('ignora redirect protocol-relative da query string', async () => {
    queryMock.redirect = '//site-malicioso.example'
    vi.mocked(supabase.auth.signUp).mockResolvedValue({
      data: { session: { access_token: 'token' } },
      error: null,
    } as never)
    renderCadastro()

    await preencherESubmeter()

    const cta = await screen.findByRole('link', { name: 'Reportar meu primeiro problema' })
    expect(cta).toHaveAttribute('href', '/novo-chamado')
  })

  it('mostra erro quando o cadastro nao inicia sessao', async () => {
    vi.mocked(supabase.auth.signUp).mockResolvedValue({
      data: { session: null },
      error: null,
    } as never)
    renderCadastro()

    await preencherESubmeter()

    expect(
      await screen.findByText('Conta criada, mas não foi possível iniciar sua sessão. Tente fazer login.'),
    ).toBeInTheDocument()
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('mostra erro de senha divergente ao sair do campo, sem submeter', async () => {
    renderCadastro()
    fireEvent.change(screen.getByLabelText(/^Senha/), { target: { value: 'Senha123!' } })
    const confirmar = screen.getByLabelText(/Confirmar senha/)
    fireEvent.change(confirmar, { target: { value: 'Outra123!' } })
    fireEvent.blur(confirmar)

    expect(await screen.findByText('As senhas não conferem')).toBeInTheDocument()
    expect(supabase.auth.signUp).not.toHaveBeenCalled()
  })
})
