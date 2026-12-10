import { ChakraProvider } from '@chakra-ui/react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import RecuperarSenhaPage from '../../pages/recuperar-senha'
import { supabase } from '@/lib/supabase'
import { theme } from '@/theme'

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      resetPasswordForEmail: vi.fn(),
    },
  },
}))

function renderPage() {
  return render(
    <ChakraProvider theme={theme}>
      <RecuperarSenhaPage />
    </ChakraProvider>,
  )
}

describe('RecuperarSenhaPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('solicita reset com redirect para /nova-senha e mostra mensagem generica', async () => {
    vi.mocked(supabase.auth.resetPasswordForEmail).mockResolvedValue({ data: {}, error: null } as never)
    renderPage()

    fireEvent.change(screen.getByLabelText(/E-mail/), { target: { value: 'ana@dev.urbana.app' } })
    fireEvent.click(screen.getByRole('button', { name: 'Enviar link de recuperação' }))

    await waitFor(() => {
      expect(supabase.auth.resetPasswordForEmail).toHaveBeenCalledWith('ana@dev.urbana.app', {
        redirectTo: `${window.location.origin}/nova-senha`,
      })
    })
    expect(screen.getByText('Se esse e-mail estiver cadastrado, enviaremos um link para redefinir sua senha.')).toBeInTheDocument()
  })
})
