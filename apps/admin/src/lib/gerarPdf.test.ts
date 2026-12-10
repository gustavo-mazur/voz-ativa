import { describe, it, expect, vi } from 'vitest'

vi.mock('jspdf', () => ({ default: class {} }))
vi.mock('html2canvas', () => ({ default: vi.fn() }))

import { gerarNomePdf } from './gerarPdf'

describe('gerarNomePdf', () => {
  it('gera o nome correto para maio de 2026', () => {
    expect(gerarNomePdf('santahelena', new Date(2026, 4, 1))).toBe(
      'relatorio-santahelena-maio-2026.pdf',
    )
  })

  it('gera o nome correto para janeiro', () => {
    expect(gerarNomePdf('municipio', new Date(2026, 0, 15))).toBe(
      'relatorio-municipio-janeiro-2026.pdf',
    )
  })

  it('gera o nome correto para dezembro', () => {
    expect(gerarNomePdf('santahelena', new Date(2025, 11, 1))).toBe(
      'relatorio-santahelena-dezembro-2025.pdf',
    )
  })

  it('preserva o slug no nome do arquivo', () => {
    const nome = gerarNomePdf('outro-municipio', new Date(2026, 2, 1))
    expect(nome).toContain('outro-municipio')
    expect(nome).toMatch(/\.pdf$/)
  })
})
