import { describe, expect, it } from 'vitest'
import {
  calcularNivel,
  calcularPorcentagemBarra,
  calcularProgressao,
  calcularProximoNivel,
  NIVEIS,
} from './gamificacao'

describe('gamificacao', () => {
  describe('calcularNivel', () => {
    it('deve retornar OBSERVADOR para 0 resolvidos', () => {
      expect(calcularNivel(0)).toBe('OBSERVADOR')
    })

    it('deve retornar OBSERVADOR para 2 resolvidos', () => {
      expect(calcularNivel(2)).toBe('OBSERVADOR')
    })

    it('deve retornar FISCAL para 3 resolvidos', () => {
      expect(calcularNivel(3)).toBe('FISCAL')
    })

    it('deve retornar FISCAL para 9 resolvidos', () => {
      expect(calcularNivel(9)).toBe('FISCAL')
    })

    it('deve retornar GUARDIAO para 10 resolvidos', () => {
      expect(calcularNivel(10)).toBe('GUARDIAO')
    })

    it('deve retornar GUARDIAO para 100 resolvidos (sem nível acima)', () => {
      expect(calcularNivel(100)).toBe('GUARDIAO')
    })
  })

  describe('calcularProximoNivel', () => {
    it('deve retornar faltam 3 para FISCAL quando 0 resolvidos', () => {
      expect(calcularProximoNivel(0)).toEqual({ faltam: 3, proximo: 'FISCAL' })
    })

    it('deve retornar faltam 1 para FISCAL quando 2 resolvidos', () => {
      expect(calcularProximoNivel(2)).toEqual({ faltam: 1, proximo: 'FISCAL' })
    })

    it('deve retornar faltam 7 para GUARDIAO quando 3 resolvidos', () => {
      expect(calcularProximoNivel(3)).toEqual({
        faltam: 7,
        proximo: 'GUARDIAO',
      })
    })

    it('deve retornar faltam 1 para GUARDIAO quando 9 resolvidos', () => {
      expect(calcularProximoNivel(9)).toEqual({
        faltam: 1,
        proximo: 'GUARDIAO',
      })
    })

    it('deve retornar null quando 10 resolvidos (nível máximo)', () => {
      expect(calcularProximoNivel(10)).toBeNull()
    })

    it('deve retornar null quando 15 resolvidos (acima do máximo)', () => {
      expect(calcularProximoNivel(15)).toBeNull()
    })
  })

  describe('calcularProgressao', () => {
    it('deve retornar dados completos do nível FISCAL para 3 resolvidos', () => {
      const resultado = calcularProgressao(3)
      expect(resultado.titulo).toBe('Fiscal da Cidade')
      expect(resultado.icone).toBe('🏅')
      expect(resultado.minimoResolvidos).toBe(3)
      expect(resultado.proximoEm).toBe(10)
    })

    it('deve retornar dados do nível OBSERVADOR para 0 resolvidos', () => {
      const resultado = calcularProgressao(0)
      expect(resultado.nivel).toBe('OBSERVADOR')
      expect(resultado.titulo).toBe('Observador da Cidade')
      expect(resultado.proximoEm).toBe(3)
    })

    it('deve retornar dados do nível GUARDIAO para 10 resolvidos', () => {
      const resultado = calcularProgressao(10)
      expect(resultado.nivel).toBe('GUARDIAO')
      expect(resultado.titulo).toBe('Guardião da Cidade')
      expect(resultado.proximoEm).toBeNull()
    })
  })

  describe('NIVEIS', () => {
    it('deve ter exatamente 3 níveis definidos', () => {
      expect(Object.keys(NIVEIS)).toHaveLength(3)
    })

    it('deve ter minimoResolvidos em ordem crescente', () => {
      expect(NIVEIS.OBSERVADOR.minimoResolvidos).toBeLessThan(
        NIVEIS.FISCAL.minimoResolvidos,
      )
      expect(NIVEIS.FISCAL.minimoResolvidos).toBeLessThan(
        NIVEIS.GUARDIAO.minimoResolvidos,
      )
    })
  })

  describe('calcularPorcentagemBarra', () => {
    it('deve retornar 0% para 0 resolvidos (OBSERVADOR início)', () => {
      expect(calcularPorcentagemBarra(0)).toBe(0)
    })

    it('deve retornar ~66.7% para 2 resolvidos (OBSERVADOR 2/3)', () => {
      const resultado = calcularPorcentagemBarra(2)
      expect(resultado).toBeCloseTo(66.67, 1)
    })

    it('deve retornar 0% para 3 resolvidos (FISCAL início)', () => {
      expect(calcularPorcentagemBarra(3)).toBe(0)
    })

    it('deve retornar ~28.6% para 5 resolvidos (FISCAL 2/7)', () => {
      const resultado = calcularPorcentagemBarra(5)
      expect(resultado).toBeCloseTo(28.57, 1)
    })

    it('deve retornar ~85.7% para 9 resolvidos (FISCAL 6/7)', () => {
      const resultado = calcularPorcentagemBarra(9)
      expect(resultado).toBeCloseTo(85.71, 1)
    })

    it('deve retornar 100% para 10 resolvidos (GUARDIAO)', () => {
      expect(calcularPorcentagemBarra(10)).toBe(100)
    })

    it('deve retornar 100% para 100 resolvidos (GUARDIAO, clamped)', () => {
      expect(calcularPorcentagemBarra(100)).toBe(100)
    })

    it('deve retornar 100% para OBSERVADOR com 3 resolvidos via fórmula (3/3*100)', () => {
      // Edge: exatamente na fronteira OBSERVADOR→FISCAL, calcularNivel retorna FISCAL
      // Portanto 3 resolvidos entra no branch FISCAL com (3-3)/7*100 = 0%
      // Isso é correto: 3 resolvidos = início do nível FISCAL = barra zerada
      expect(calcularPorcentagemBarra(3)).toBe(0)
    })
  })
})
