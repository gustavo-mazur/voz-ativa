import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { env } from '@/env'
import { isRecord } from '@/lib/guards'

const STALE_24H = 24 * 60 * 60 * 1000

export interface MunicipioConfig {
  id: string
  nome: string
  estado: string
  primary_color: string | null
  latitude: number | null
  longitude: number | null
}

export const getMunicipioSlug = () => {
  if (typeof window === 'undefined') return env.NEXT_PUBLIC_MUNICIPIO_SLUG
  const hostname = window.location.hostname

  // Em domínios da Vercel (*.vercel.app) e em localhost, o primeiro rótulo do
  // host NÃO é um município — é o nome do projeto/preview. Mesma lógica do
  // middleware.ts: só extrai o slug em domínio próprio (ex: toledo.vozativa.com.br).
  const isVercelOrLocal =
    hostname.endsWith('.vercel.app') ||
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname === '127.0.0.1'

  if (!isVercelOrLocal) {
    const parts = hostname.split('.')
    const isSubdomain = parts.length >= 3 && parts[0] !== 'www'
    if (isSubdomain && parts[0]) return parts[0]
  }

  return env.NEXT_PUBLIC_MUNICIPIO_SLUG
}

export const municipioConfigQueryKey = (slug: string) =>
  ['municipio-config', slug] as const

/**
 * Hook centralizado para dados do município (id + cor).
 * Cache de 24h — injeta --color-primary no CSS automaticamente.
 * Substitui useMunicipioColor e elimina a query duplicada de id em useCategorias.
 */
export function useMunicipioConfig() {
  const slug = getMunicipioSlug()

  const { data } = useQuery<MunicipioConfig | null>({
    queryKey: municipioConfigQueryKey(slug),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('municipios')
        .select('id, nome, estado, primary_color, latitude, longitude')
        .eq('slug', slug)
        .single()

      if (error) {
        console.warn('[useMunicipioConfig]', error.message, { slug })
        return null
      }

      if (!isRecord(data)) return null
      const id = typeof data['id'] === 'string' ? data['id'] : null
      if (!id) return null

      return {
        id,
        nome: typeof data['nome'] === 'string' ? data['nome'] : '',
        estado: typeof data['estado'] === 'string' ? data['estado'] : 'PR',
        primary_color:
          typeof data['primary_color'] === 'string' ? data['primary_color'] : null,
        latitude: typeof data['latitude'] === 'number' ? data['latitude'] : null,
        longitude: typeof data['longitude'] === 'number' ? data['longitude'] : null,
      }
    },
    staleTime: STALE_24H,
    gcTime: STALE_24H,
    retry: 1,
  })

  // Injeta a cor primária como CSS variable sempre que o valor mudar
  useEffect(() => {
    if (data?.primary_color) {
      document.documentElement.style.setProperty(
        '--color-primary',
        data.primary_color,
      )
    }
  }, [data?.primary_color])

  return data ?? null
}

/**
 * Lê o municipio_id do cache React Query sem disparar nova query.
 * Usado por hooks dependentes (ex: useCategorias) para evitar round-trips extras.
 */
export function useMunicipioIdFromCache(): string | undefined {
  const slug = getMunicipioSlug()
  const queryClient = useQueryClient()
  const cached = queryClient.getQueryData<MunicipioConfig | null>(
    municipioConfigQueryKey(slug),
  )
  return cached?.id
}
