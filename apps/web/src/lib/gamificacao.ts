export type NivelUsuario = 'OBSERVADOR' | 'FISCAL' | 'GUARDIAO'

export interface ProgressaoNivel {
  nivel: NivelUsuario
  titulo: string
  descricao: string
  icone: string
  minimoResolvidos: number
  proximoEm: number | null
}

export const NIVEIS: Record<NivelUsuario, ProgressaoNivel> = {
  OBSERVADOR: {
    nivel: 'OBSERVADOR',
    titulo: 'Observador da Cidade',
    descricao: 'Você está começando a fazer a diferença',
    icone: '👁️',
    minimoResolvidos: 0,
    proximoEm: 3,
  },
  FISCAL: {
    nivel: 'FISCAL',
    titulo: 'Fiscal da Cidade',
    descricao: 'Você já ajudou a resolver problemas reais',
    icone: '🏅',
    minimoResolvidos: 3,
    proximoEm: 10,
  },
  GUARDIAO: {
    nivel: 'GUARDIAO',
    titulo: 'Guardião da Cidade',
    descricao: 'Você é referência na sua comunidade',
    icone: '🏆',
    minimoResolvidos: 10,
    proximoEm: null,
  },
}

export function calcularNivel(totalResolvidos: number): NivelUsuario {
  if (totalResolvidos >= 10) return 'GUARDIAO'
  if (totalResolvidos >= 3) return 'FISCAL'
  return 'OBSERVADOR'
}

export function calcularProgressao(totalResolvidos: number): ProgressaoNivel {
  const nivel = calcularNivel(totalResolvidos)
  return NIVEIS[nivel]
}

export function calcularProximoNivel(
  totalResolvidos: number,
): { faltam: number; proximo: NivelUsuario } | null {
  const nivelAtual = calcularNivel(totalResolvidos)
  const dadosAtual = NIVEIS[nivelAtual]

  if (dadosAtual.proximoEm === null) return null

  const proximoNivel: NivelUsuario =
    nivelAtual === 'OBSERVADOR' ? 'FISCAL' : 'GUARDIAO'
  const proximoMinimo = NIVEIS[proximoNivel].minimoResolvidos

  return {
    faltam: proximoMinimo - totalResolvidos,
    proximo: proximoNivel,
  }
}

/** Calcula a porcentagem da barra de progresso dentro do nível atual (0–100). */
export function calcularPorcentagemBarra(totalResolvidos: number): number {
  const nivel = calcularNivel(totalResolvidos)

  let porcentagem = 0
  if (nivel === 'OBSERVADOR') {
    porcentagem = (totalResolvidos / 3) * 100
  } else if (nivel === 'FISCAL') {
    porcentagem = ((totalResolvidos - 3) / 7) * 100
  } else {
    porcentagem = 100
  }

  return Math.min(Math.max(porcentagem, 0), 100)
}
