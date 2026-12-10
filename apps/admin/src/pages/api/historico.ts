import type { NextApiRequest, NextApiResponse } from 'next'
import type { SupabaseClient } from '@supabase/supabase-js'
import { parseIncidenteFilters, buildIncidenteQuery } from '@/lib/api-helpers'

const PAGE_SIZE = 25
const SERVER_SORT_COLS = new Set(['criado_em', 'resolvido_em', 'status', 'urgencia', 'secretaria'])

export interface IncidenteHistorico {
  id: string
  status: string
  urgencia: string
  criado_em: string
  resolvido_em: string | null
  secretaria: string | null
  endereco_aproximado: string | null
  categorias: { nome: string; icone: string } | null
  chamados_count: number
  duracao_dias: number | null
}

export interface FiltrosDisponiveis {
  categorias: { nome: string; icone: string }[]
  secretarias: string[]
}

export interface HistoricoResponse {
  data: IncidenteHistorico[]
  count: number
  municipio_slug: string
  filtros?: FiltrosDisponiveis
}

async function fetchHistoricoFiltros(supabase: SupabaseClient, municipio_id: string): Promise<FiltrosDisponiveis> {
  const [resCats, resSecs] = await Promise.all([
    supabase.from('incidentes').select('categorias(nome, icone)').eq('municipio_id', municipio_id),
    supabase.from('incidentes').select('secretaria').eq('municipio_id', municipio_id).not('secretaria', 'is', null),
  ])
  const catMap = new Map<string, { nome: string; icone: string }>()
  for (const inc of resCats.data ?? []) {
    const cat = inc.categorias as unknown as { nome: string; icone: string } | null
    if (cat?.nome) catMap.set(cat.nome, cat)
  }
  const secSet = new Set<string>()
  for (const inc of resSecs.data ?? []) {
    if (inc.secretaria) secSet.add(inc.secretaria as string)
  }
  return {
    categorias: Array.from(catMap.values()).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    secretarias: Array.from(secSet).sort((a, b) => a.localeCompare(b, 'pt-BR')),
  }
}

function formatHistoricoResponse(
  result: any,
  resMunicipio: any,
  filtrosDisponiveis?: FiltrosDisponiveis
): HistoricoResponse {
  type RawRow = {
    id: unknown; status: unknown; urgencia: unknown; criado_em: unknown; resolvido_em: unknown
    secretaria: unknown; endereco_aproximado: unknown; categorias: unknown; chamados: unknown
  }
  const rawData = (result.data as unknown as RawRow[]) ?? []
  const data: IncidenteHistorico[] = rawData.map((inc) => {
    const cat = inc.categorias as { nome: string; icone: string } | null
    const chs = inc.chamados as Array<{ count: number }> | null
    let duracao_dias: number | null = null
    if (inc.resolvido_em) {
      const ms = new Date(inc.resolvido_em as string).getTime() - new Date(inc.criado_em as string).getTime()
      duracao_dias = Math.round((ms / (1000 * 60 * 60 * 24)) * 10) / 10
    }
    return {
      id: inc.id as string, status: inc.status as string, urgencia: inc.urgencia as string,
      criado_em: inc.criado_em as string, resolvido_em: (inc.resolvido_em as string | null) ?? null,
      secretaria: (inc.secretaria as string | null) ?? null,
      endereco_aproximado: (inc.endereco_aproximado as string | null) ?? null,
      categorias: cat, chamados_count: chs?.[0]?.count ?? 0, duracao_dias,
    }
  })
  return {
    data, count: result.count ?? 0,
    municipio_slug: (resMunicipio.data as { slug: string } | null)?.slug ?? 'municipio',
    filtros: filtrosDisponiveis,
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  const context = parseIncidenteFilters(req, res)
  if (!context) return
  const { supabase, municipio_id } = context
  const { page, status, categoria, secretaria, busca, sort_col, sort_dir, all, include_filtros } = req.query

  try {
    const hasCat = typeof categoria === 'string' && categoria.trim() !== ''
    let q = buildIncidenteQuery(supabase, municipio_id, {
      selectStr: `id, status, urgencia, criado_em, resolvido_em, secretaria, endereco_aproximado, ${hasCat ? 'categorias!inner(nome, icone)' : 'categorias(nome, icone)'}, chamados(count)`,
      countExact: true, status: typeof status === 'string' && status ? status : undefined,
      categoria: hasCat ? (categoria as string) : undefined,
      secretaria: typeof secretaria === 'string' && secretaria ? secretaria : undefined,
      busca: typeof busca === 'string' ? busca : undefined,
    })
    const col = typeof sort_col === 'string' && SERVER_SORT_COLS.has(sort_col) ? sort_col : 'criado_em'
    q = q.order(col, { ascending: sort_dir === 'asc' })
    if (all !== 'true') {
      const pNum = typeof page === 'string' ? Math.max(0, parseInt(page, 10) || 0) : 0
      q = q.range(pNum * PAGE_SIZE, pNum * PAGE_SIZE + PAGE_SIZE - 1)
    }

    const [result, resMun, filtros] = await Promise.all([
      q, supabase.from('municipios').select('slug').eq('id', municipio_id).single(),
      include_filtros === 'true' ? fetchHistoricoFiltros(supabase, municipio_id) : Promise.resolve(undefined)
    ])
    if (result.error) throw result.error
    return res.status(200).json(formatHistoricoResponse(result, resMun, filtros))
  } catch (err) {
    return res.status(500).json({ error: String(err) })
  }
}
