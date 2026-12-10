import { render, screen, fireEvent } from '@testing-library/react'
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import { MapaFiltros } from './MapaFiltros'

describe('MapaFiltros Component', () => {
  const categoriasMock = [
    { id: 'cat-1', nome: 'Buraco na via', icone: '🕳️' },
    { id: 'cat-2', nome: 'Vazamento de água', icone: '💧' },
  ]

  const mockSetStatusFiltro = vi.fn()
  const mockSetCategoriaFiltro = vi.fn()
  const mockSetExibirHeatmap = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('deve renderizar chips de status, categorias, contagem e mapa de calor', () => {
    render(
      <MapaFiltros
        categorias={categoriasMock}
        statusFiltro="TODOS"
        setStatusFiltro={mockSetStatusFiltro}
        categoriaFiltro={null}
        setCategoriaFiltro={mockSetCategoriaFiltro}
        totalResultados={12}
        exibirHeatmap={false}
        setExibirHeatmap={mockSetExibirHeatmap}
      />
    )

    expect(screen.getByRole('button', { name: 'Todos' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abertos' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Resolvidos' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Buraco na via/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Vazamento de água/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Calor/i })).toBeInTheDocument()
    expect(screen.getByText('12')).toBeInTheDocument()
  })

  it('deve expor a barra de filtros como trilho flutuante acessível', () => {
    render(
      <MapaFiltros
        categorias={categoriasMock}
        statusFiltro="TODOS"
        setStatusFiltro={mockSetStatusFiltro}
        categoriaFiltro={null}
        setCategoriaFiltro={mockSetCategoriaFiltro}
        totalResultados={12}
        exibirHeatmap={false}
        setExibirHeatmap={mockSetExibirHeatmap}
      />
    )

    const rail = screen.getByTestId('map-filter-rail')

    expect(rail).toHaveAttribute('aria-label', 'Filtros do mapa')
    expect(rail).toHaveAttribute('data-placement', 'floating')
  })

  it('deve marcar chips selecionados com aria-pressed', () => {
    render(
      <MapaFiltros
        categorias={categoriasMock}
        statusFiltro="RESOLVIDOS"
        setStatusFiltro={mockSetStatusFiltro}
        categoriaFiltro="cat-1"
        setCategoriaFiltro={mockSetCategoriaFiltro}
        totalResultados={12}
        exibirHeatmap={true}
        setExibirHeatmap={mockSetExibirHeatmap}
      />
    )

    expect(screen.getByRole('button', { name: 'Resolvidos' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Buraco na via/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Calor/i })).toHaveAttribute('aria-pressed', 'true')
  })

  it('deve chamar setStatusFiltro ao clicar em um botão de status', () => {
    render(
      <MapaFiltros
        categorias={categoriasMock}
        statusFiltro="TODOS"
        setStatusFiltro={mockSetStatusFiltro}
        categoriaFiltro={null}
        setCategoriaFiltro={mockSetCategoriaFiltro}
        totalResultados={5}
        exibirHeatmap={false}
        setExibirHeatmap={mockSetExibirHeatmap}
      />
    )

    // Clica em "Resolvidos"
    const resolvidosBtn = screen.getByRole('button', { name: 'Resolvidos' })
    fireEvent.click(resolvidosBtn)

    expect(mockSetStatusFiltro).toHaveBeenCalledWith('RESOLVIDOS')
  })

  it('deve chamar setCategoriaFiltro ao clicar em uma categoria', () => {
    render(
      <MapaFiltros
        categorias={categoriasMock}
        statusFiltro="TODOS"
        setStatusFiltro={mockSetStatusFiltro}
        categoriaFiltro={null}
        setCategoriaFiltro={mockSetCategoriaFiltro}
        totalResultados={5}
        exibirHeatmap={false}
        setExibirHeatmap={mockSetExibirHeatmap}
      />
    )

    // Clica na categoria "Buraco na via"
    const buracoBtn = screen.getByRole('button', { name: /Buraco na via/ })
    fireEvent.click(buracoBtn)

    expect(mockSetCategoriaFiltro).toHaveBeenCalledWith('cat-1')
  })

  it('deve desmarcar a categoria atual ao clicar novamente na mesma categoria selecionada', () => {
    render(
      <MapaFiltros
        categorias={categoriasMock}
        statusFiltro="TODOS"
        setStatusFiltro={mockSetStatusFiltro}
        categoriaFiltro="cat-1"
        setCategoriaFiltro={mockSetCategoriaFiltro}
        totalResultados={5}
        exibirHeatmap={false}
        setExibirHeatmap={mockSetExibirHeatmap}
      />
    )

    // Clica novamente na categoria "Buraco na via" que já estava selecionada
    const buracoBtn = screen.getByRole('button', { name: /Buraco na via/ })
    fireEvent.click(buracoBtn)

    expect(mockSetCategoriaFiltro).toHaveBeenCalledWith(null)
  })

  it('deve chamar setExibirHeatmap ao clicar no botão do mapa de calor', () => {
    render(
      <MapaFiltros
        categorias={categoriasMock}
        statusFiltro="TODOS"
        setStatusFiltro={mockSetStatusFiltro}
        categoriaFiltro={null}
        setCategoriaFiltro={mockSetCategoriaFiltro}
        totalResultados={5}
        exibirHeatmap={false}
        setExibirHeatmap={mockSetExibirHeatmap}
      />
    )

    // Clica no botão do mapa de calor
    const heatmapBtn = screen.getByRole('button', { name: /Calor/i })
    fireEvent.click(heatmapBtn)

    expect(mockSetExibirHeatmap).toHaveBeenCalledWith(true)
  })
})
