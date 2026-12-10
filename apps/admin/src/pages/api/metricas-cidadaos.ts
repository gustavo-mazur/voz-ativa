import type { NextApiRequest, NextApiResponse } from 'next'
import { parseIncidenteFilters } from '@/lib/api-helpers'

export interface MetricasCidadaosResponse {
  totalCadastrados: number
  ativosNoPeriodo: number
  niveis: {
    OBSERVADOR: number
    FISCAL: number
    GUARDIAO: number
  }
  maisAtivo: {
    nickname: string
    chamados: number
  } | null
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  const context = parseIncidenteFilters(req, res)
  if (!context) return

  const { supabase, municipio_id, inicio, fim } = context

  try {
    let chamadosQuery = supabase
      .from('chamados')
      .select('usuario_id')
      .eq('municipio_id', municipio_id)

    if (typeof inicio === 'string' && inicio) chamadosQuery = chamadosQuery.gte('criado_em', inicio)
    if (typeof fim === 'string' && fim) chamadosQuery = chamadosQuery.lte('criado_em', fim)

    const [resUsuarios, resChamados] = await Promise.all([
      supabase.from('usuarios').select('nivel').eq('municipio_id', municipio_id),
      chamadosQuery,
    ])

    if (resUsuarios.error) throw resUsuarios.error
    if (resChamados.error) throw resChamados.error

    const usuarios = resUsuarios.data ?? []
    const chamados = resChamados.data ?? []

    const niveis = { OBSERVADOR: 0, FISCAL: 0, GUARDIAO: 0 }
    for (const u of usuarios) {
      const n = u.nivel as string
      if (n === 'OBSERVADOR') niveis.OBSERVADOR++
      else if (n === 'FISCAL') niveis.FISCAL++
      else if (n === 'GUARDIAO') niveis.GUARDIAO++
    }

    const userCounts = new Map<string, number>()
    for (const c of chamados) {
      const uid = c.usuario_id as string
      userCounts.set(uid, (userCounts.get(uid) ?? 0) + 1)
    }

    let maisAtivo: { nickname: string; chamados: number } | null = null
    if (userCounts.size > 0) {
      const [topId, topCount] = Array.from(userCounts.entries()).reduce(
        (best, cur) => (cur[1] > best[1] ? cur : best),
      )
      const { data: uData } = await supabase
        .from('usuarios')
        .select('nickname')
        .eq('id', topId)
        .single()
      if (uData) {
        maisAtivo = {
          nickname: (uData as { nickname: string }).nickname,
          chamados: topCount,
        }
      }
    }

    const response: MetricasCidadaosResponse = {
      totalCadastrados: usuarios.length,
      ativosNoPeriodo: userCounts.size,
      niveis,
      maisAtivo,
    }

    return res.status(200).json(response)
  } catch (err) {
    console.error('[api/metricas-cidadaos]', err)
    return res.status(500).json({ error: String(err) })
  }
}
