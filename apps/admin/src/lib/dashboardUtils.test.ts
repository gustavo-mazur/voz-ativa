import { describe, it, expect } from 'vitest'
import { calcularTempoMedio, calcularTaxaResolucao, agruparPorMes } from './dashboardUtils'

describe('calcularTempoMedio', () => {
  it('retorna a média correta para dois incidentes resolvidos', () => {
    const result = calcularTempoMedio([
      { criado_em: '2026-01-01', resolvido_em: '2026-01-11' }, // 10 dias
      { criado_em: '2026-01-01', resolvido_em: '2026-01-13' }, // 12 dias
    ])
    expect(result).toBe(11.0)
  })

  it('retorna 0 para lista vazia (sem divisão por zero)', () => {
    expect(calcularTempoMedio([])).toBe(0)
  })

  it('ignora itens sem resolvido_em', () => {
    const result = calcularTempoMedio([
      { criado_em: '2026-01-01', resolvido_em: null },
      { criado_em: '2026-01-01', resolvido_em: '2026-01-11' }, // 10 dias
    ])
    expect(result).toBe(10.0)
  })

  it('retorna 0 quando todos os itens estão sem resolvido_em', () => {
    const result = calcularTempoMedio([
      { criado_em: '2026-01-01', resolvido_em: null },
      { criado_em: '2026-02-01', resolvido_em: null },
    ])
    expect(result).toBe(0)
  })

  it('arredonda para 1 casa decimal', () => {
    const result = calcularTempoMedio([
      { criado_em: '2026-01-01', resolvido_em: '2026-01-02' }, // 1 dia
      { criado_em: '2026-01-01', resolvido_em: '2026-01-03' }, // 2 dias
      { criado_em: '2026-01-01', resolvido_em: '2026-01-03' }, // 2 dias
    ])
    // média = 5/3 ≈ 1.667 → 1.7
    expect(result).toBe(1.7)
  })
})

describe('calcularTaxaResolucao', () => {
  it('retorna 61.5 para 8 resolvidos de 13', () => {
    expect(calcularTaxaResolucao(8, 13)).toBe(61.5)
  })

  it('retorna 0 quando total é 0 (sem divisão por zero)', () => {
    expect(calcularTaxaResolucao(0, 0)).toBe(0)
  })

  it('retorna 100 quando todos foram resolvidos', () => {
    expect(calcularTaxaResolucao(10, 10)).toBe(100)
  })

  it('retorna 0 quando nenhum foi resolvido', () => {
    expect(calcularTaxaResolucao(0, 5)).toBe(0)
  })

  it('arredonda para 1 casa decimal', () => {
    expect(calcularTaxaResolucao(1, 3)).toBe(33.3) // 33.333...
  })
})

describe('agruparPorMes', () => {
  it('sempre retorna exatamente 6 itens', () => {
    const result = agruparPorMes([], 6)
    expect(result).toHaveLength(6)
  })

  it('retorna N itens quando meses=N', () => {
    expect(agruparPorMes([], 3)).toHaveLength(3)
    expect(agruparPorMes([], 12)).toHaveLength(12)
  })

  it('meses sem dados têm abertos=0 e resolvidos=0', () => {
    const result = agruparPorMes([], 6)
    result.forEach((m) => {
      expect(m.abertos).toBe(0)
      expect(m.resolvidos).toBe(0)
    })
  })

  it('conta corretamente incidentes do mês atual', () => {
    const agora = new Date()
    const inicioMes = new Date(agora.getFullYear(), agora.getMonth(), 1).toISOString()
    const resolvidoMes = new Date(agora.getFullYear(), agora.getMonth(), 5).toISOString()

    const incidentes = [
      { criado_em: inicioMes, status: 'ABERTO', resolvido_em: null },
      { criado_em: inicioMes, status: 'RESOLVIDO', resolvido_em: resolvidoMes },
    ]

    const result = agruparPorMes(incidentes, 6)
    const mesAtual = result[result.length - 1]!
    expect(mesAtual.abertos).toBe(2)
    expect(mesAtual.resolvidos).toBe(1)
  })

  it('cada item tem a propriedade mes preenchida', () => {
    const result = agruparPorMes([], 6)
    result.forEach((m) => {
      expect(typeof m.mes).toBe('string')
      expect(m.mes.length).toBeGreaterThan(0)
    })
  })
})
