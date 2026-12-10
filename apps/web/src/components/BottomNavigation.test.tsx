import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ChakraProvider } from '@chakra-ui/react'
import { forwardRef } from 'react'
import { BottomNavigation } from './BottomNavigation'
import { theme } from '@/theme'

let pathname = '/'

vi.mock('next/router', () => ({
  useRouter: () => ({ pathname }),
}))

vi.mock('next/link', () => {
  const MockLink = forwardRef<HTMLAnchorElement, { href: string; children: React.ReactNode }>(
    ({ href, children, ...props }, ref) => (
      <a href={href} {...props} ref={ref}>
        {children}
      </a>
    ),
  )
  MockLink.displayName = 'MockLink'
  return { default: MockLink }
})

function renderNav(path: string) {
  pathname = path
  return render(
    <ChakraProvider theme={theme}>
      <BottomNavigation />
    </ChakraProvider>
  )
}

describe('BottomNavigation', () => {
  it('marca Mapa como ativo na home', () => {
    renderNav('/')
    expect(screen.getByText('Mapa').closest('a')).toHaveAttribute('aria-current', 'page')
  })

  it('marca Mapa como ativo na rota de mapa', () => {
    renderNav('/mapa')
    expect(screen.getByText('Mapa').closest('a')).toHaveAttribute('aria-current', 'page')
  })

  it('renderiza o link de Perfil na barra de navegacao', () => {
    renderNav('/')
    expect(screen.getByText('Perfil')).toBeInTheDocument()
    expect(screen.getByText('Perfil').closest('a')).toHaveAttribute('href', '/perfil')
  })

  it('renderiza o botao flutuante de camera integrado', () => {
    renderNav('/')
    const cameraBtn = screen.getByLabelText('Criar chamado')
    expect(cameraBtn).toBeInTheDocument()
    expect(cameraBtn).toHaveAttribute('href', '/novo-chamado')
  })

  it('esconde o botao de camera na rota de perfil', () => {
    renderNav('/perfil')
    expect(screen.queryByLabelText('Criar chamado')).not.toBeInTheDocument()
  })

  it('mantem a barra de navegacao na rota de perfil', () => {
    renderNav('/perfil')
    expect(screen.getByText('Perfil')).toBeInTheDocument()
  })
})

