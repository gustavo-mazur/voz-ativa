import { describe, it, expect } from 'vitest'
import {
  CENTRO_PADRAO,
  parseCoordenadas,
  filtrarChamadosPorStatus,
  filtrarChamadosPorCategoria,
  combinarFiltros,
  calcularCentroMapa,
  type ChamadoMinimal
} from './mapa-utils'

const mockChamados: ChamadoMinimal[] = [
  { id: '1', localizacao: 'POINT(-54.3312 -24.8621)', status: 'ABERTO', categoria_id: 'cat-1' },
  { id: '2', localizacao: 'POINT(-54.3320 -24.8630)', status: 'RESOLVIDO', categoria_id: 'cat-1' },
  { id: '3', localizacao: 'POINT(-54.3330 -24.8640)', status: 'RESOLVIDO', categoria_id: 'cat-2' },
]

describe('Mapa Utils - parseCoordenadas', () => {
  it('deve inverter corretamente longitude e latitude para formato Leaflet', () => {
    const res = parseCoordenadas('POINT(-54.3312 -24.8621)')
    expect(res).toEqual(CENTRO_PADRAO)
  })

  it('deve retornar CENTRO_PADRAO para entrada inválida', () => {
    expect(parseCoordenadas('')).toEqual(CENTRO_PADRAO)
    expect(parseCoordenadas('POINT(invalid)')).toEqual(CENTRO_PADRAO)
  })

  it('deve usar o fallback recebido quando entrada é inválida', () => {
    expect(parseCoordenadas('', [-25.0, -53.0])).toEqual([-25.0, -53.0])
  })
})

describe('Mapa Utils - Filtros', () => {
  it('deve filtrar corretamente por status', () => {
    const abertos = filtrarChamadosPorStatus(mockChamados, 'ABERTOS')
    expect(abertos.length).toBe(1)
    expect(abertos[0]?.id).toBe('1')

    const resolvidos = filtrarChamadosPorStatus(mockChamados, 'RESOLVIDOS')
    expect(resolvidos.length).toBe(2)
  })

  it('deve filtrar corretamente por categoria', () => {
    const cat1 = filtrarChamadosPorCategoria(mockChamados, 'cat-1')
    expect(cat1.length).toBe(2)
  })

  it('deve combinar filtros com sucesso', () => {
    const resultado = combinarFiltros(mockChamados, { status: 'RESOLVIDOS', categoriaId: 'cat-1' })
    expect(resultado.length).toBe(1)
    expect(resultado[0]?.id).toBe('2')
  })
})

describe('Mapa Utils - calcularCentroMapa', () => {
  it('deve calcular o centro geográfico médio', () => {
    const centro = calcularCentroMapa([
      { id: '1', localizacao: 'POINT(-54.0 -24.0)', status: 'ABERTO', categoria_id: '1' },
      { id: '2', localizacao: 'POINT(-54.2 -24.2)', status: 'ABERTO', categoria_id: '1' }
    ])
    expect(centro).toEqual([-24.1, -54.1])
  })

  it('deve retornar o fallback recebido para lista vazia', () => {
    expect(calcularCentroMapa([], [-25.0, -53.0])).toEqual([-25.0, -53.0])
  })
})
