import { create } from 'zustand'
import type { Periodo } from '@/hooks/useDashboard'

export type OpcaoPeriodo = '7d' | '30d' | '90d' | '180d' | 'all'

export const LABELS_PERIODO: Record<OpcaoPeriodo, string> = {
  '7d': 'Esta semana',
  '30d': 'Este mês',
  '90d': 'Últimos 3 meses',
  '180d': 'Últimos 6 meses',
  all: 'Todo o histórico',
}

function calcularPeriodo(opcao: OpcaoPeriodo): Periodo {
  const fim = new Date()
  const inicio = new Date()

  switch (opcao) {
    case '7d':
      inicio.setDate(inicio.getDate() - 7)
      break
    case '30d':
      inicio.setDate(inicio.getDate() - 30)
      break
    case '90d':
      inicio.setDate(inicio.getDate() - 90)
      break
    case '180d':
      inicio.setDate(inicio.getDate() - 180)
      break
    case 'all':
      inicio.setFullYear(2000, 0, 1)
      inicio.setHours(0, 0, 0, 0)
      break
  }

  return { inicio, fim }
}

interface PeriodoState {
  opcao: OpcaoPeriodo
  periodo: Periodo
  setOpcao: (opcao: OpcaoPeriodo) => void
}

export const usePeriodoStore = create<PeriodoState>((set) => ({
  opcao: '30d',
  periodo: calcularPeriodo('30d'),
  setOpcao: (opcao) => set({ opcao, periodo: calcularPeriodo(opcao) }),
}))
