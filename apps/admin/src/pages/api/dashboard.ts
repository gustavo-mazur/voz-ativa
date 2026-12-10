import type { NextApiRequest, NextApiResponse } from 'next'
import type { SupabaseClient } from '@supabase/supabase-js'
import { parseIncidenteFilters } from '@/lib/api-helpers'
import {
  calcularTempoMedio,
  agruparPorMes,
  type DashboardData,
  type PorCategoria,
  type PorSecretaria,
  type PorArea,
} from '@/lib/dashboardUtils'

async function runDashboardQueries(
  supabase: SupabaseClient,
  municipio_id: string,
  periodoInicio?: string,
  periodoFim?: string
) {
  const seteDiasAtras = new Date()
  seteDiasAtras.setDate(seteDiasAtras.getDate() - 7)

  let qAbertos = supabase
    .from('incidentes')
    .select('*', { count: 'exact', head: true })
    .eq('municipio_id', municipio_id)
    .eq('status', 'ABERTO')

  let qAndamento = supabase
    .from('incidentes')
    .select('*', { count: 'exact', head: true })
    .eq('municipio_id', municipio_id)
    .in('status', ['EM_ANALISE', 'EM_EXECUCAO'])

  let qResolvidosSemana = supabase
    .from('incidentes')
    .select('*', { count: 'exact', head: true })
    .eq('municipio_id', municipio_id)
    .eq('status', 'RESOLVIDO')
    .gte('resolvido_em', seteDiasAtras.toISOString())

  let qTempoMedio = supabase
    .from('incidentes')
    .select('criado_em, resolvido_em')
    .eq('municipio_id', municipio_id)
    .eq('status', 'RESOLVIDO')
    .not('resolvido_em', 'is', null)

  let qCategorias = supabase
    .from('incidentes')
    .select('status, categorias(nome, icone)')
    .eq('municipio_id', municipio_id)

  const seisAtras = new Date()
  seisAtras.setMonth(seisAtras.getMonth() - 5)
  seisAtras.setDate(1)
  seisAtras.setHours(0, 0, 0, 0)

  let qEvolucao = supabase
    .from('incidentes')
    .select('criado_em, resolvido_em, status')
    .eq('municipio_id', municipio_id)
    .gte('criado_em', seisAtras.toISOString())

  let qSecretarias = supabase
    .from('incidentes')
    .select('secretaria, status, criado_em, resolvido_em')
    .eq('municipio_id', municipio_id)
    .not('secretaria', 'is', null)

  let qAreas = supabase
    .from('incidentes')
    .select('endereco_aproximado, urgencia, chamados(count)')
    .eq('municipio_id', municipio_id)
    .not('endereco_aproximado', 'is', null)
    .neq('status', 'RESOLVIDO')

  if (periodoInicio && periodoFim) {
    qAbertos = qAbertos.gte('criado_em', periodoInicio).lte('criado_em', periodoFim)
    qAndamento = qAndamento.gte('criado_em', periodoInicio).lte('criado_em', periodoFim)
    qResolvidosSemana = qResolvidosSemana.gte('criado_em', periodoInicio).lte('criado_em', periodoFim)
    qTempoMedio = qTempoMedio.gte('criado_em', periodoInicio).lte('criado_em', periodoFim)
    qCategorias = qCategorias.gte('criado_em', periodoInicio).lte('criado_em', periodoFim)
    qEvolucao = supabase
      .from('incidentes')
      .select('criado_em, resolvido_em, status')
      .eq('municipio_id', municipio_id)
      .gte('criado_em', periodoInicio)
      .lte('criado_em', periodoFim)
    qSecretarias = qSecretarias.gte('criado_em', periodoInicio).lte('criado_em', periodoFim)
    qAreas = qAreas.gte('criado_em', periodoInicio).lte('criado_em', periodoFim)
  }

  const qMunicipio = supabase
    .from('municipios')
    .select('nome, slug')
    .eq('id', municipio_id)
    .single()

  const qTotalResolvidos = supabase
    .from('incidentes')
    .select('*', { count: 'exact', head: true })
    .eq('municipio_id', municipio_id)
    .eq('status', 'RESOLVIDO')

  return Promise.all([
    qAbertos, qAndamento, qResolvidosSemana, qTempoMedio, qCategorias,
    qEvolucao, qSecretarias, qAreas, qMunicipio, qTotalResolvidos
  ])
}

function buildDashboardResponse([
  resAbertos, resAndamento, resResolvidosSemana, resTempoMedio,
  resCategorias, resEvolucao, resSecretarias, resAreas, resMunicipio, resTotalResolvidos
]: any[]): DashboardData {
  const catMap = new Map<string, { icone: string; total: number; resolvidos: number }>()
  for (const inc of resCategorias.data ?? []) {
    const cat = inc.categorias as unknown as { nome: string; icone: string } | null
    if (!cat) continue
    const entry = catMap.get(cat.nome) ?? { icone: cat.icone, total: 0, resolvidos: 0 }
    entry.total += 1
    if (inc.status === 'RESOLVIDO') entry.resolvidos += 1
    catMap.set(cat.nome, entry)
  }
  const porCategoria: PorCategoria[] = Array.from(catMap.entries()).map(([categoria, v]) => ({
    categoria,
    icone: v.icone,
    total: v.total,
    resolvidos: v.resolvidos,
    percentualResolucao: v.total > 0 ? Math.round((v.resolvidos / v.total) * 100) : 0,
  }))

  const secMap = new Map<string, Array<{ criado_em: string; resolvido_em: string | null; status: string }>>()
  for (const inc of resSecretarias.data ?? []) {
    const sec = inc.secretaria ?? 'Não atribuído'
    const arr = secMap.get(sec) ?? []
    arr.push({ criado_em: inc.criado_em, resolvido_em: inc.resolvido_em, status: inc.status })
    secMap.set(sec, arr)
  }
  const porSecretaria: PorSecretaria[] = Array.from(secMap.entries())
    .map(([secretaria, items]) => ({
      secretaria,
      total: items.length,
      resolvidos: items.filter((i) => i.status === 'RESOLVIDO').length,
      tempoMedioDias: calcularTempoMedio(items),
    }))
    .sort((a, b) => b.resolvidos - a.resolvidos)

  const porArea: PorArea[] = (resAreas.data ?? [])
    .map((inc: any) => {
      const chamados = inc.chamados as unknown as Array<{ count: number }>
      return {
        endereco: inc.endereco_aproximado ?? '',
        total: chamados?.[0]?.count ?? 0,
        urgencia: inc.urgencia as 'CRITICO' | 'ATENCAO' | 'NORMAL',
      }
    })
    .sort((a: PorArea, b: PorArea) => b.total - a.total)
    .slice(0, 5)

  const municipio = resMunicipio.data && typeof resMunicipio.data === 'object' && 'nome' in resMunicipio.data && 'slug' in resMunicipio.data
    ? { nome: resMunicipio.data.nome as string, slug: resMunicipio.data.slug as string }
    : undefined

  return {
    resumo: {
      totalAbertos: resAbertos.count ?? 0,
      totalEmAndamento: resAndamento.count ?? 0,
      resolvidosSemana: resResolvidosSemana.count ?? 0,
      tempoMedioDias: calcularTempoMedio(resTempoMedio.data ?? []),
      totalResolvidos: resTotalResolvidos.count ?? 0,
    },
    porCategoria,
    evolucaoMensal: agruparPorMes(resEvolucao.data ?? [], 6),
    porSecretaria,
    porArea,
    municipio,
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  const context = parseIncidenteFilters(req, res)
  if (!context) return
  try {
    const results = await runDashboardQueries(context.supabase, context.municipio_id, context.inicio, context.fim)
    return res.status(200).json(buildDashboardResponse(results))
  } catch (err) {
    console.error('[api/dashboard]', err)
    return res.status(500).json({ error: String(err) })
  }
}
