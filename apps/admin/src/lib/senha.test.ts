import { describe, it, expect } from 'vitest'
import { gerarSenhaTemporaria, ALFABETO_SENHA } from './senha'

describe('gerarSenhaTemporaria', () => {
  it('gera senha com o tamanho padrão de 16', () => {
    expect(gerarSenhaTemporaria()).toHaveLength(16)
  })

  it('respeita o tamanho informado', () => {
    expect(gerarSenhaTemporaria(24)).toHaveLength(24)
  })

  it('usa apenas caracteres do alfabeto permitido', () => {
    const senha = gerarSenhaTemporaria(64)
    for (const ch of senha) {
      expect(ALFABETO_SENHA).toContain(ch)
    }
  })

  it('gera valores diferentes em chamadas distintas', () => {
    expect(gerarSenhaTemporaria()).not.toBe(gerarSenhaTemporaria())
  })
})
