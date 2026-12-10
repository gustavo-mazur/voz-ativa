/* eslint-disable @typescript-eslint/no-explicit-any */
import { render, screen } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { MapaPopup, calcularDiferencaDias, type ChamadoMapaData } from './MapaPopup'
import { useAuthStore } from '@/stores/authStore'

// Mock react-leaflet para evitar problemas com MapContext no JSDOM
vi.mock('react-leaflet', () => ({
  Popup: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="leaflet-popup">{children}</div>
  ),
}))

// Mock do authStore
vi.mock('@/stores/authStore', () => ({
  useAuthStore: vi.fn(),
}))

vi.mock('@/hooks/useMunicipioConfig', () => ({
  useMunicipioConfig: () => ({ id: 'm1', nome: 'Toledo', estado: 'PR', primary_color: null, latitude: null, longitude: null }),
}))

describe('calcularDiferencaDias', () => {
  it('deve retornar "1 dia" para diferença de 1 dia', () => {
    const dataInicio = '2026-05-20T10:00:00Z'
    const dataFim = '2026-05-21T10:00:00Z'
    expect(calcularDiferencaDias(dataInicio, dataFim)).toBe('1 dia')
  })

  it('deve retornar "5 dias" para diferença de 5 dias', () => {
    const dataInicio = '2026-05-20T10:00:00Z'
    const dataFim = '2026-05-25T10:00:00Z'
    expect(calcularDiferencaDias(dataInicio, dataFim)).toBe('5 dias')
  })

  it('deve retornar no mínimo "1 dia" para datas no mesmo dia ou muito próximas', () => {
    const dataInicio = '2026-05-20T10:00:00Z'
    const dataFim = '2026-05-20T12:00:00Z'
    expect(calcularDiferencaDias(dataInicio, dataFim)).toBe('1 dia')
  })
})

describe('MapaPopup Component', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  const chamadoResolvido: ChamadoMapaData = {
    id: 'chamado-1',
    protocolo: 'SH-2026-00001',
    status: 'RESOLVIDO',
    categoriaNome: 'Buraco na via',
    categoriaIcone: '🕳️',
    lat: -24.8621,
    lng: -54.3312,
    fotoUrl: 'https://example.com/foto.jpg',
    endereco: 'Rua Paraná, 123',
    criadoEm: '2026-05-10T10:00:00Z',
    resolvidoEm: '2026-05-15T10:00:00Z',
    usuarioId: 'user-alberto',
  }

  const chamadoAberto: ChamadoMapaData = {
    id: 'chamado-2',
    protocolo: 'SH-2026-00002',
    status: 'ABERTO',
    categoriaNome: 'Iluminação pública',
    categoriaIcone: '💡',
    lat: -24.8631,
    lng: -54.3322,
    endereco: 'Avenida Brasil, 456',
    criadoEm: '2026-05-20T10:00:00Z',
    usuarioId: 'user-alberto',
  }

  it('Caso 1: chamado RESOLVIDO (público) - deve renderizar detalhes completos e foto', () => {
    // Visitante deslogado
    vi.mocked(useAuthStore).mockImplementation((selector: any) => selector({ perfil: null }))

    render(<MapaPopup chamado={chamadoResolvido} />)

    expect(screen.getByText('🕳️ Buraco na via')).toBeInTheDocument()
    expect(screen.getByText('Rua Paraná, 123')).toBeInTheDocument()
    expect(screen.getByText('Resolvido em 5 dias')).toBeInTheDocument()
    expect(screen.getByText('Ver protocolo SH-2026-00001 →')).toBeInTheDocument()

    const img = screen.getByAltText('Resolução') as HTMLImageElement
    expect(img).toBeInTheDocument()
    expect(img.src).toBe('https://example.com/foto.jpg')
    expect(img.getAttribute('loading')).toBe('lazy')
  })

  it('Caso 2: chamado ABERTO (sem login) - deve ocultar endereço e exibir botão de login', () => {
    // Visitante deslogado
    vi.mocked(useAuthStore).mockImplementation((selector: any) => selector({ perfil: null }))

    render(<MapaPopup chamado={chamadoAberto} />)

    expect(screen.getByText('💡 Iluminação pública')).toBeInTheDocument()
    expect(screen.getByText('Toledo, PR')).toBeInTheDocument()
    expect(screen.queryByText('Avenida Brasil, 456')).not.toBeInTheDocument()
    expect(screen.getByText('Aguardando resolução')).toBeInTheDocument()
    expect(screen.getByText('Entrar para ver detalhes')).toBeInTheDocument()
    expect(screen.getByText('Reportar outro problema aqui →')).toBeInTheDocument()
  })

  it('Caso 2: chamado ABERTO (de terceiros) - deve ocultar endereço e não exibir botão de login se já logado', () => {
    // Visitante logado como outro usuário
    vi.mocked(useAuthStore).mockImplementation((selector: any) =>
      selector({ perfil: { id: 'user-outro', nickname: 'Outro' } })
    )

    render(<MapaPopup chamado={chamadoAberto} />)

    expect(screen.getByText('💡 Iluminação pública')).toBeInTheDocument()
    expect(screen.getByText('Toledo, PR')).toBeInTheDocument()
    expect(screen.queryByText('Avenida Brasil, 456')).not.toBeInTheDocument()
    expect(screen.queryByText('Entrar para ver detalhes')).not.toBeInTheDocument()
    expect(screen.getByText('Aguardando resolução')).toBeInTheDocument()
  })

  it('Caso 3: chamado ABERTO (proprietário logado) - deve exibir endereço detalhado e tempo decorrido', () => {
    // Visitante logado e é o autor do chamado
    vi.mocked(useAuthStore).mockImplementation((selector: any) =>
      selector({ perfil: { id: 'user-alberto', nickname: 'Alberto' } })
    )

    // Ajusta o tempo atual para simular diferença controlada (ex: criadoEm = há 4 dias)
    const mockDate = new Date('2026-05-24T10:00:00Z')
    vi.useFakeTimers()
    vi.setSystemTime(mockDate)

    render(<MapaPopup chamado={chamadoAberto} />)

    expect(screen.getByText('💡 Iluminação pública')).toBeInTheDocument()
    expect(screen.getByText('Avenida Brasil, 456')).toBeInTheDocument()
    expect(screen.getByText('Aguardando resolução · há 4 dias')).toBeInTheDocument()
    expect(screen.getByText('Ver meu chamado →')).toBeInTheDocument()

    vi.useRealTimers()
  })
})
