import { describe, it, expect } from 'vitest'
import {
  criarPayloadMudarStatusIncidente,
  descricaoChamadosAtualizados,
  queryKeysAposMudarStatusIncidente,
  proximoStatusPermitido,
  scoreParaUrgencia,
  ordenarPorUrgencia,
  parseCoordenadasPostgis,
} from './admin'
import { calcularTempoAberto } from './date'

describe('admin utils', () => {
  it('proximoStatusPermitido deve retornar as transições corretas', () => {
    expect(proximoStatusPermitido('ABERTO')).toEqual(['EM_ANALISE', 'EM_EXECUCAO'])
    expect(proximoStatusPermitido('EM_ANALISE')).toEqual(['EM_EXECUCAO'])
    expect(proximoStatusPermitido('EM_EXECUCAO')).toEqual(['RESOLVIDO'])
    expect(proximoStatusPermitido('RESOLVIDO')).toEqual([])
  })

  it('criarPayloadMudarStatusIncidente deve preparar argumentos da RPC', () => {
    expect(
      criarPayloadMudarStatusIncidente({
        incidenteId: 'inc-1',
        novoStatus: 'EM_EXECUCAO',
        secretaria: ' Sec. de Obras ',
        nota: ' Reparo agendado ',
      }),
    ).toEqual({
      p_incidente_id: 'inc-1',
      p_novo_status: 'EM_EXECUCAO',
      p_secretaria: 'Sec. de Obras',
      p_nota_interna: 'Reparo agendado',
    })
  })

  it('criarPayloadMudarStatusIncidente deve exigir secretaria para execução', () => {
    expect(() =>
      criarPayloadMudarStatusIncidente({
        incidenteId: 'inc-1',
        novoStatus: 'EM_EXECUCAO',
        secretaria: ' ',
        nota: '',
      }),
    ).toThrow('Secretaria é obrigatória para este status')
  })

  it('descricaoChamadosAtualizados deve informar chamados atualizados sem prometer notificações', () => {
    expect(descricaoChamadosAtualizados(1)).toBe('1 chamado atualizado.')
    expect(descricaoChamadosAtualizados(3)).toBe('3 chamados atualizados.')
  })

  it('queryKeysAposMudarStatusIncidente deve cobrir detalhe, lista e dashboard', () => {
    expect(queryKeysAposMudarStatusIncidente('inc-1')).toEqual([
      ['incidente', 'inc-1'],
      ['incidentes'],
      ['dashboard'],
    ])
  })

  it('scoreParaUrgencia deve classificar corretamente o score', () => {
    expect(scoreParaUrgencia(76)).toBe('CRITICO')
    expect(scoreParaUrgencia(71)).toBe('CRITICO')
    expect(scoreParaUrgencia(70)).toBe('ATENCAO')
    expect(scoreParaUrgencia(42)).toBe('ATENCAO')
    expect(scoreParaUrgencia(30)).toBe('ATENCAO')
    expect(scoreParaUrgencia(29)).toBe('NORMAL')
    expect(scoreParaUrgencia(12)).toBe('NORMAL')
  })

  it('ordenarPorUrgencia deve colocar CRÍTICO antes de ATENÇÃO e NORMAL', () => {
    const incidentes: Array<{ id: number; urgencia: 'NORMAL' | 'ATENCAO' | 'CRITICO' }> = [
      { id: 1, urgencia: 'NORMAL' },
      { id: 2, urgencia: 'CRITICO' },
      { id: 3, urgencia: 'ATENCAO' },
    ]

    const ordenado = ordenarPorUrgencia(incidentes)

    expect(ordenado.map((incidente) => incidente.urgencia)).toEqual(['CRITICO', 'ATENCAO', 'NORMAL'])
  })

  it('calcularTempoAberto deve formatar a data corretamente', () => {
    const agora = new Date().getTime()
    
    // 1 minuto
    const dataMin = new Date(agora - 1000 * 60)
    expect(calcularTempoAberto(dataMin)).toBe('há 1 minuto')

    // 2 horas
    const dataHora = new Date(agora - 1000 * 60 * 60 * 2)
    expect(calcularTempoAberto(dataHora)).toBe('há 2 horas')

    // 27 dias
    const dataDias = new Date(agora - 1000 * 60 * 60 * 24 * 27)
    expect(calcularTempoAberto(dataDias)).toBe('há 27 dias')
  })

  it('parseCoordenadasPostgis deve converter POINT PostGIS para coordenadas Leaflet', () => {
    expect(parseCoordenadasPostgis('POINT(-54.3312 -24.8621)')).toEqual({
      lat: -24.8621,
      lng: -54.3312,
    })
  })
})
