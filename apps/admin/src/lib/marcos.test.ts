import { describe, it, expect } from 'vitest'
import { verificarMarco, getMarcos } from './marcos'

describe('verificarMarco', () => {
  it('retorna o marco de 25 quando totalAtual=25 e totalAnterior=24', () => {
    const marco = verificarMarco(25, 24, 'Santa Helena')
    expect(marco?.total).toBe(25)
  })

  it('retorna o marco de 25 com pulo de 5 (totalAtual=25, totalAnterior=20)', () => {
    const marco = verificarMarco(25, 20, 'Santa Helena')
    expect(marco?.total).toBe(25)
  })

  it('retorna null quando nenhum marco está entre totalAnterior e totalAtual (30, 26)', () => {
    const marco = verificarMarco(30, 26, 'Santa Helena')
    expect(marco).toBeNull()
  })

  it('retorna null quando totalAtual === totalAnterior', () => {
    expect(verificarMarco(25, 25, 'Santa Helena')).toBeNull()
  })

  it('retorna null quando totalAtual < totalAnterior', () => {
    expect(verificarMarco(20, 25, 'Santa Helena')).toBeNull()
  })

  it('retorna o marco mais alto quando vários marcos são cruzados de uma vez', () => {
    const marco = verificarMarco(100, 0, 'Santa Helena')
    expect(marco?.total).toBe(100)
  })

  it('retorna o marco de 10 na primeira vez (totalAnterior=0)', () => {
    const marco = verificarMarco(10, 0, 'Santa Helena')
    expect(marco?.total).toBe(10)
  })

  it('retorna null abaixo do primeiro marco', () => {
    expect(verificarMarco(9, 0, 'Santa Helena')).toBeNull()
  })

  it('retorna null acima do último marco sem cruzá-lo', () => {
    expect(verificarMarco(150, 101, 'Santa Helena')).toBeNull()
  })

  it('verificarMarco(26, 24) retorna o marco de 25', () => {
    const marco = verificarMarco(26, 24, 'Santa Helena')
    expect(marco?.total).toBe(25)
  })

  it('verificarMarco(100, 99) retorna o marco de 100', () => {
    const marco = verificarMarco(100, 99, 'Santa Helena')
    expect(marco?.total).toBe(100)
  })

  it('getMarcos retorna 4 marcos nos totais corretos', () => {
    const marcos = getMarcos('Santa Helena')
    expect(marcos).toHaveLength(4)
    expect(marcos.map((m) => m.total)).toEqual([10, 25, 50, 100])
  })

  it('interpola o nome do municipio na mensagem', () => {
    const marcos = getMarcos('Toledo')
    expect(marcos[0]?.mensagem).toContain('Toledo')
  })
})
