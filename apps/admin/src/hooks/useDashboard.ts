import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAdminAuthStore } from '@/stores/adminAuthStore'
import {
  calcularTempoMedio,
  agruparPorMes,
  type DashboardData,
  type ResumoDashboard,
  type PorCategoria,
  type EvolucaoMensal,
  type PorSecretaria,
  type PorArea,
} from '@/lib/dashboardUtils'

export type { ResumoDashboard, PorCategoria, EvolucaoMensal, PorSecretaria, PorArea, DashboardData }
export { calcularTempoMedio, agruparPorMes }

export interface Periodo {
  inicio: Date
  fim: Date
}

const STALE_TIME = 5 * 60 * 1000

export function useDashboard(periodo?: Periodo) {
  const queryClient = useQueryClient()
  const perfil = useAdminAuthStore((s) => s.perfil)

  const query = useQuery({
    queryKey: [
      'dashboard',
      perfil?.municipio_id,
      periodo?.inicio.toISOString(),
      periodo?.fim.toISOString(),
    ],
    queryFn: async (): Promise<DashboardData> => {
      if (!perfil?.municipio_id) throw new Error('Sem perfil')

      const params = new URLSearchParams({ municipio_id: perfil.municipio_id })
      if (periodo) {
        params.set('inicio', periodo.inicio.toISOString())
        params.set('fim', periodo.fim.toISOString())
      }

      // fallow-ignore-next-line
      const res = await fetch(`/api/dashboard?${params.toString()}`)
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error((body as { error?: string }).error ?? `HTTP ${res.status}`)
      }
      return res.json() as Promise<DashboardData>
    },
    enabled: !!perfil?.municipio_id,
    staleTime: STALE_TIME,
  })

  const refetch = () => {
    void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
  }

  return {
    resumo: query.data?.resumo,
    porCategoria: query.data?.porCategoria,
    evolucaoMensal: query.data?.evolucaoMensal,
    porSecretaria: query.data?.porSecretaria,
    porArea: query.data?.porArea,
    municipio: query.data?.municipio,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch,
  }
}
