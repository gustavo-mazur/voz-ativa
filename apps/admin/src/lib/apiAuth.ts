// apps/admin/src/lib/apiAuth.ts
import { createServerClient } from '@supabase/ssr'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { NextApiRequest, NextApiResponse } from 'next'
import { ADMIN_AUTH_COOKIE_NAME } from './authCookie'
import { isSuperadminAtivo } from './adminRoles'

export interface SuperadminContext {
  service: SupabaseClient
  userId: string
  municipioId: string
}

// Valida a sessao do chamador (cookie) e exige papel SUPERADMIN ativo.
// Em caso de falha, ja responde (401/403/500) e retorna null.
export async function requireSuperadmin(
  req: NextApiRequest,
  res: NextApiResponse,
): Promise<SuperadminContext | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !anon || !serviceKey) {
    res.status(500).json({ error: 'Supabase não configurado' })
    return null
  }

  const sessionClient = createServerClient(url, anon, {
    cookieOptions: { name: ADMIN_AUTH_COOKIE_NAME },
    cookies: {
      getAll: () =>
        Object.entries(req.cookies).map(([name, value]) => ({
          name,
          value: value ?? '',
        })),
      // No-op: a persistencia de refresh fica a cargo do client do browser.
      setAll: () => {},
    },
  })

  const {
    data: { user },
  } = await sessionClient.auth.getUser()

  if (!user) {
    res.status(401).json({ error: 'Não autenticado' })
    return null
  }

  const service = createClient(url, serviceKey)
  const { data: perfil } = await service
    .from('admins')
    .select('municipio_id, role, ativo')
    .eq('id', user.id)
    .single()

  if (!isSuperadminAtivo(perfil)) {
    res.status(403).json({ error: 'Acesso restrito a SUPERADMIN' })
    return null
  }

  return { service, userId: user.id, municipioId: perfil!.municipio_id as string }
}
