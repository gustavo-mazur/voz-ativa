import { isRecord } from './guards'

export const STATUS_CHAMADO_CONFIG = {
  ABERTO: { label: 'Aberto', color: 'gray' },
  EM_ANALISE: { label: 'Em análise', color: 'yellow' },
  EM_EXECUCAO: { label: 'Em execução', color: 'orange' },
  RESOLVIDO: { label: 'Resolvido', color: 'green' },
} as const

export type StatusChamado = keyof typeof STATUS_CHAMADO_CONFIG
export type StatusFiltroChamado = 'TODOS' | StatusChamado

export const STATUS_FILTRO_CHAMADO_VALUES: readonly StatusFiltroChamado[] = [
  'TODOS',
  'ABERTO',
  'EM_ANALISE',
  'EM_EXECUCAO',
  'RESOLVIDO',
]

export interface CategoriaResumo {
  nome: string
  icone: string
}

export function isStatusChamado(value: unknown): value is StatusChamado {
  return typeof value === 'string' && value in STATUS_CHAMADO_CONFIG
}

export function isStatusFiltroChamado(
  value: string,
): value is StatusFiltroChamado {
  return (STATUS_FILTRO_CHAMADO_VALUES as readonly string[]).includes(value)
}

export function isCategoriaResumo(value: unknown): value is CategoriaResumo {
  if (!isRecord(value)) return false
  return typeof value['nome'] === 'string' && typeof value['icone'] === 'string'
}
