import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { isRecord } from '@/lib/guards'
import { env } from '@/env'
import {
  getMunicipioSlug,
  municipioConfigQueryKey,
  type MunicipioConfig,
} from './useMunicipioConfig'

export interface Categoria {
  id: string
  municipio_id: string
  nome: string
  icone: string
  nivel_risco: 'ALTO' | 'MEDIO' | 'BAIXO'
  ativa: boolean
}

function isCategoria(value: unknown): value is Categoria {
  if (!isRecord(value)) return false
  return (
    typeof value['id'] === 'string' &&
    typeof value['municipio_id'] === 'string' &&
    typeof value['nome'] === 'string' &&
    typeof value['icone'] === 'string' &&
    (value['nivel_risco'] === 'ALTO' ||
      value['nivel_risco'] === 'MEDIO' ||
      value['nivel_risco'] === 'BAIXO') &&
    typeof value['ativa'] === 'boolean'
  )
}

// Categorias raramente mudam — 10 minutos é seguro
const STALE_CATEGORIAS = 10 * 60 * 1000

export function useCategorias() {
  // Primeiro tenta o municipio_id do perfil do usuário logado
  const municipioIdFromPerfil = useAuthStore((s) => s.perfil?.municipio_id)

  // Fallback: lê do cache do useMunicipioConfig (sem disparar nova query)
  const slug = getMunicipioSlug()
  const queryClient = useQueryClient()
  const cached = queryClient.getQueryData<MunicipioConfig | null>(
    municipioConfigQueryKey(slug),
  )
  const municipioIdFromCache = cached?.id

  // Usa o primeiro disponível: perfil > cache do municipio-config > env slug como key
  const municipioId = municipioIdFromPerfil ?? municipioIdFromCache
  const queryKey = municipioId
    ? ['categorias', municipioId]
    : ['categorias', env.NEXT_PUBLIC_MUNICIPIO_SLUG]

  return useQuery<Categoria[]>({
    queryKey,
    queryFn: async () => {
      let resolvedId = municipioId

      // Só busca o ID se não tiver nenhum dos dois acima
      if (!resolvedId) {
        const { data: municipio, error: municipioError } = await supabase
          .from('municipios')
          .select('id')
          .eq('slug', env.NEXT_PUBLIC_MUNICIPIO_SLUG)
          .single()

        if (municipioError) throw municipioError
        resolvedId =
          isRecord(municipio) && typeof municipio['id'] === 'string'
            ? municipio['id']
            : undefined
      }

      if (!resolvedId) return []

      const { data, error } = await supabase
        .from('categorias')
        .select('*')
        .eq('municipio_id', resolvedId)
        .eq('ativa', true)
        .order('nome')

      if (error) throw error
      if (!Array.isArray(data)) return []
      return data.filter(isCategoria)
    },
    staleTime: STALE_CATEGORIAS,
    // Habilitado sempre — quando useMunicipioConfig já carregou, a query usa o cache
    // e resolve em 0 round-trips extras
    enabled: true,
  })
}
