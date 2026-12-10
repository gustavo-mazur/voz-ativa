export type UrgenciaChamado = 'NORMAL' | 'ATENCAO' | 'CRITICO'
export type CategoriaRisco = 'ALTO' | 'MEDIO' | 'BAIXO'

export type CalcularScoreInput = {
  categoriaRisco: CategoriaRisco
  diasSemResolucao: number
  vizinhosNoRaio: number
}

export type ChamadoNoRaio = {
  id: string
  incidente_id: string | null
}

export function calcularScore({
  categoriaRisco,
  diasSemResolucao,
  vizinhosNoRaio,
}: CalcularScoreInput): number {
  const pesos: Record<CategoriaRisco, number> = {
    ALTO: 40,
    MEDIO: 20,
    BAIXO: 10,
  }

  const scoreVizinhos = Math.min(vizinhosNoRaio * 3, 40)
  const scoreTempo = Math.min(diasSemResolucao * 0.5, 30)

  return pesos[categoriaRisco] + scoreVizinhos + scoreTempo
}

export function calcularDiasSemResolucao(
  criadoEm: string | null | undefined,
  agora = new Date(),
): number {
  // Payloads antigos podem não enviar criado_em; nesses casos preservamos 0 dias.
  if (!criadoEm) return 0

  const criadoEmDate = new Date(criadoEm)
  const criadoEmMs = criadoEmDate.getTime()
  const agoraMs = agora.getTime()

  if (!Number.isFinite(criadoEmMs) || !Number.isFinite(agoraMs)) return 0
  if (criadoEmMs > agoraMs) return 0

  const millisecondsPerDay = 24 * 60 * 60 * 1000
  return Math.floor((agoraMs - criadoEmMs) / millisecondsPerDay)
}

export function filtrarChamadoAtual<T extends { id: string }>(
  chamados: T[],
  chamadoAtualId: string,
): T[] {
  return chamados.filter((chamado) => chamado.id !== chamadoAtualId)
}

export function scoreParaUrgencia(score: number): UrgenciaChamado {
  if (score > 70) return 'CRITICO'
  if (score >= 30) return 'ATENCAO'
  return 'NORMAL'
}
