import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAdminAuthStore } from '@/stores/adminAuthStore'

export type StatusChamado = 'ABERTO' | 'EM_ANALISE' | 'EM_EXECUCAO' | 'RESOLVIDO'
export type UrgenciaChamado = 'CRITICO' | 'ATENCAO' | 'NORMAL'

export interface Incidente {
  id: string
  municipio_id: string
  categoria_id: string
  status: StatusChamado
  urgencia: UrgenciaChamado
  score_urgencia: number
  secretaria: string | null
  criado_em: string
  atualizado_em: string
  resolvido_em: string | null
  endereco_aproximado: string | null
  categorias: {
    nome: string
    icone: string
  }
  chamados: Array<{ count: number }>
}

export interface UseIncidentesOptions {
  status?: StatusChamado | 'TODOS' | 'EM_ANDAMENTO'
  orderBy?: 'urgencia' | 'criado_em' | 'score_urgencia'
}

export function useIncidentes(options: UseIncidentesOptions = {}) {
  const { status = 'TODOS', orderBy = 'score_urgencia' } = options
  const perfil = useAdminAuthStore((s) => s.perfil)

  return useQuery({
    queryKey: ['incidentes', perfil?.municipio_id, status, orderBy],
    queryFn: async () => {
      if (!perfil?.municipio_id) {
        return []
      }

      let query = supabase
        .from('incidentes')
        .select('*, categorias(nome, icone), chamados(count)')
        .eq('municipio_id', perfil.municipio_id)

      if (status === 'EM_ANDAMENTO') {
        query = query.in('status', ['EM_ANALISE', 'EM_EXECUCAO'])
      } else if (status !== 'TODOS') {
        query = query.eq('status', status)
      }

      // Ordenação padrão
      if (orderBy === 'score_urgencia') {
        query = query.order('score_urgencia', { ascending: false })
      } else if (orderBy === 'criado_em') {
        query = query.order('criado_em', { ascending: false })
      } else if (orderBy === 'urgencia') {
        query = query.order('score_urgencia', { ascending: false })
      }

      const { data, error } = await query

      if (error) {
        throw error
      }

      return data as unknown as Incidente[]
    },
    enabled: !!perfil?.municipio_id,
    staleTime: 30 * 1000, // 30s cache
  })
}
