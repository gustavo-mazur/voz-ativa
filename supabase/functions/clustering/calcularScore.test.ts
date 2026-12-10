import { assertEquals } from 'https://deno.land/std@0.177.0/testing/asserts.ts'
import {
  calcularDiasSemResolucao,
  calcularScore,
  filtrarChamadoAtual,
  scoreParaUrgencia,
} from './scoring.ts'

Deno.test('Cenário 1: buraco recém reportado, sem vizinhos', () => {
  const result = calcularScore({
    categoriaRisco: 'ALTO',
    diasSemResolucao: 0,
    vizinhosNoRaio: 0,
  })
  assertEquals(result, 40)
})

Deno.test('Cenário 2: buraco com 8 vizinhos, 0 dias → ATENCAO', () => {
  const result = calcularScore({
    categoriaRisco: 'ALTO',
    diasSemResolucao: 0,
    vizinhosNoRaio: 8,
  })
  assertEquals(result, 64) // 40 + 24 = 64
  assertEquals(scoreParaUrgencia(result), 'ATENCAO')
})

Deno.test('Cenário 3: esgoto antigo com 0 vizinhos, 60 dias → limite máximo de tempo', () => {
  const result = calcularScore({
    categoriaRisco: 'BAIXO',
    diasSemResolucao: 60,
    vizinhosNoRaio: 0,
  })
  assertEquals(result, 40) // 10 + 30 = 40
})

Deno.test('Cenário 4: cap de vizinhos (14+ vizinhos = máximo 40pts)', () => {
  const result = calcularScore({
    categoriaRisco: 'MEDIO',
    diasSemResolucao: 0,
    vizinhosNoRaio: 20,
  })
  assertEquals(result, 60) // 20 + 40 = 60
})

Deno.test('Cenário 5: scoreParaUrgencia', () => {
  assertEquals(scoreParaUrgencia(71), 'CRITICO')
  assertEquals(scoreParaUrgencia(70), 'ATENCAO')
  assertEquals(scoreParaUrgencia(30), 'ATENCAO')
  assertEquals(scoreParaUrgencia(29), 'NORMAL')
})

Deno.test('Cenário 6: calcularDiasSemResolucao usa criado_em ISO quando disponível', () => {
  assertEquals(
    calcularDiasSemResolucao(
      '2026-05-16T12:00:00.000Z',
      new Date('2026-05-19T12:00:00.000Z'),
    ),
    3,
  )
})

Deno.test('Cenário 7: calcularDiasSemResolucao mantém 0 sem criado_em válido', () => {
  assertEquals(calcularDiasSemResolucao(undefined), 0)
  assertEquals(calcularDiasSemResolucao(null), 0)
  assertEquals(calcularDiasSemResolucao('data-invalida'), 0)
})

Deno.test('Cenário 8: filtrarChamadoAtual remove o próprio chamado dos vizinhos', () => {
  const vizinhos = [
    { id: 'chamado-atual', incidente_id: null },
    { id: 'vizinho-1', incidente_id: null },
    { id: 'vizinho-2', incidente_id: 'incidente-1' },
  ]

  assertEquals(filtrarChamadoAtual(vizinhos, 'chamado-atual'), [
    { id: 'vizinho-1', incidente_id: null },
    { id: 'vizinho-2', incidente_id: 'incidente-1' },
  ])
})
