import { createClient, SupabaseClient } from '@supabase/supabase-js'
import type { NextApiRequest, NextApiResponse } from 'next'

export interface ApiContext {
  supabase: SupabaseClient
  municipio_id: string
  inicio?: string
  fim?: string
}

export function parseIncidenteFilters(req: NextApiRequest, res: NextApiResponse): ApiContext | null {
  const { municipio_id, inicio, fim } = req.query

  if (!municipio_id || typeof municipio_id !== 'string') {
    res.status(400).json({ error: 'municipio_id required' })
    return null
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL

  if (!serviceKey || !supabaseUrl) {
    res.status(500).json({ error: 'SUPABASE_SERVICE_ROLE_KEY not configured' })
    return null
  }

  const supabase = createClient(supabaseUrl, serviceKey)

  return {
    supabase,
    municipio_id,
    inicio: typeof inicio === 'string' ? inicio : undefined,
    fim: typeof fim === 'string' ? fim : undefined,
  }
}

export function buildIncidenteQuery(
  supabase: SupabaseClient,
  municipio_id: string,
  options?: {
    selectStr?: string
    countExact?: boolean
    status?: string | string[]
    inicio?: string
    fim?: string
    categoria?: string
    secretaria?: string
    busca?: string
  }
) {
  let q = supabase.from('incidentes').select(
    options?.selectStr ?? '*',
    options?.countExact ? { count: 'exact' } : undefined
  ).eq('municipio_id', municipio_id)

  if (options?.status) {
    if (options.status === 'EM_ANDAMENTO') {
      q = q.in('status', ['EM_ANALISE', 'EM_EXECUCAO'])
    } else if (Array.isArray(options.status)) {
      q = q.in('status', options.status)
    } else {
      q = q.eq('status', options.status)
    }
  }

  if (options?.inicio) {
    q = q.gte('criado_em', options.inicio)
  }

  if (options?.fim) {
    q = q.lte('criado_em', options.fim)
  }

  if (options?.categoria) {
    q = q.eq('categorias.nome', options.categoria)
  }

  if (options?.secretaria) {
    q = q.eq('secretaria', options.secretaria)
  }

  if (options?.busca && options.busca.trim()) {
    q = q.ilike('endereco_aproximado', `%${options.busca.trim()}%`)
  }

  return q
}
