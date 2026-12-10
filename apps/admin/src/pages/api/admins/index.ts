// apps/admin/src/pages/api/admins/index.ts
import type { NextApiRequest, NextApiResponse } from 'next'
import type { SupabaseClient } from '@supabase/supabase-js'
import { requireSuperadmin } from '@/lib/apiAuth'
import { criarAdminSchema } from '@/lib/adminSchemas'
import { gerarSenhaTemporaria } from '@/lib/senha'

async function mapearEmails(
  service: SupabaseClient,
  ids: string[],
): Promise<Record<string, string>> {
  const { data, error } = await service.auth.admin.listUsers({ page: 1, perPage: 1000 })
  if (error) {
    console.error('[api/admins] listUsers falhou', error)
  }
  const mapa: Record<string, string> = {}
  for (const u of data?.users ?? []) {
    if (ids.includes(u.id)) mapa[u.id] = u.email ?? ''
  }
  return mapa
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const ctx = await requireSuperadmin(req, res)
  if (!ctx) return

  if (req.method === 'GET') {
    const { data, error } = await ctx.service
      .from('admins')
      .select('id, nome, role, ativo, criado_em')
      .eq('municipio_id', ctx.municipioId)
      .order('criado_em', { ascending: true })
    if (error) return res.status(500).json({ error: error.message })
    const ids = (data ?? []).map((a) => a.id as string)
    const emails = await mapearEmails(ctx.service, ids)
    const admins = (data ?? []).map((a) => ({ ...a, email: emails[a.id as string] ?? '' }))
    return res.status(200).json({ admins })
  }

  if (req.method === 'POST') {
    const parsed = criarAdminSchema.safeParse(req.body)
    if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos' })
    const { email, nome, role } = parsed.data

    const senhaTemporaria = gerarSenhaTemporaria()
    const { data: created, error: createErr } = await ctx.service.auth.admin.createUser({
      email,
      password: senhaTemporaria,
      email_confirm: true,
    })
    if (createErr || !created?.user) {
      return res.status(400).json({ error: createErr?.message ?? 'Não foi possível criar a conta' })
    }

    const { error: insErr } = await ctx.service.from('admins').insert({
      id: created.user.id,
      municipio_id: ctx.municipioId,
      nome,
      role,
      ativo: true,
      senha_provisoria: true,
    })
    if (insErr) {
      // Rollback do usuario de auth se o insert do admin falhar.
      const { error: rollbackErr } = await ctx.service.auth.admin.deleteUser(created.user.id)
      if (rollbackErr) {
        console.error('[api/admins] rollback falhou — usuário auth órfão sem linha em admins:', created.user.id, rollbackErr)
      }
      return res.status(400).json({ error: insErr.message })
    }

    return res.status(201).json({ email, senhaTemporaria })
  }

  if (req.method === 'PATCH') {
    const { id, ativo } = (req.body ?? {}) as { id?: unknown; ativo?: unknown }
    if (typeof id !== 'string' || typeof ativo !== 'boolean') {
      return res.status(400).json({ error: 'Dados inválidos' })
    }
    if (id === ctx.userId) {
      return res.status(400).json({ error: 'Você não pode desativar a si mesmo' })
    }
    const { error } = await ctx.service
      .from('admins')
      .update({ ativo })
      .eq('id', id)
      .eq('municipio_id', ctx.municipioId)
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ ok: true })
  }

  res.setHeader('Allow', 'GET, POST, PATCH')
  return res.status(405).json({ error: 'Método não permitido' })
}
