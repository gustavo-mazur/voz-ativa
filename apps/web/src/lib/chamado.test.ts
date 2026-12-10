import { describe, expect, it } from 'vitest'
import {
  formatarLocalizacaoPoint,
  novoChamadoSchema,
  parseCoordenadaManual,
  validarRequisitosChamado,
} from './chamado'

describe('chamado', () => {
  it('deve validar titulo obrigatorio e descricao longa', () => {
    expect(
      novoChamadoSchema.safeParse({ titulo: '', descricao: '' }).success,
    ).toBe(false)

    expect(
      novoChamadoSchema.safeParse({
        titulo: 'Buraco na rua',
        descricao: 'a'.repeat(501),
      }).success,
    ).toBe(false)
  })

  it('deve formatar localizacao com longitude primeiro', () => {
    expect(formatarLocalizacaoPoint({ lat: -24.8621, lng: -54.3312 })).toBe(
      'POINT(-54.3312 -24.8621)',
    )
  })

  it('deve converter coordenada manual com virgula decimal', () => {
    expect(parseCoordenadaManual('-24,8621')).toBe(-24.8621)
    expect(parseCoordenadaManual('abc')).toBeNull()
  })

  it('deve bloquear submit sem foto, categoria ou localizacao', () => {
    expect(
      validarRequisitosChamado({
        temFoto: false,
        categoriaId: 'cat-1',
        lat: -24.8621,
        lng: -54.3312,
      }),
    ).toBe('Adicione uma foto')

    expect(
      validarRequisitosChamado({
        temFoto: true,
        categoriaId: null,
        lat: -24.8621,
        lng: -54.3312,
      }),
    ).toBe('Selecione uma categoria')

    expect(
      validarRequisitosChamado({
        temFoto: true,
        categoriaId: 'cat-1',
        lat: null,
        lng: -54.3312,
      }),
    ).toBe('Informe a localização do chamado')
  })
})
