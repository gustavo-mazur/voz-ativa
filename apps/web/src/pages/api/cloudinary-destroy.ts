import type { NextApiRequest, NextApiResponse } from 'next'
import crypto from 'crypto'
import { createServerClient } from '@supabase/ssr'
import { env } from '@/env'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido' })
  }

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return Object.entries(req.cookies)
            .filter((item): item is [string, string] => typeof item[1] === 'string')
            .map(([name, value]) => ({ name, value }))
        },
        setAll() {}
      }
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return res.status(401).json({ error: 'Não autorizado' })
  }

  const body = req.body as { publicId?: unknown }
  const publicId = body?.publicId
  if (typeof publicId !== 'string' || !publicId) {
    return res.status(400).json({ error: 'publicId obrigatório' })
  }

  const timestamp = Math.round(Date.now() / 1000)
  const toSign = `public_id=${publicId}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`
  const signature = crypto.createHash('sha1').update(toSign).digest('hex')

  const form = new URLSearchParams()
  form.append('public_id', publicId)
  form.append('timestamp', String(timestamp))
  form.append('api_key', env.CLOUDINARY_API_KEY)
  form.append('signature', signature)

  try {
    const resp = await fetch(
      `https://api.cloudinary.com/v1_1/${env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/destroy`,
      { method: 'POST', body: form },
    )
    if (!resp.ok) {
      return res.status(resp.status).json({ ok: false, error: 'Erro ao destruir imagem no Cloudinary' })
    }
    const json: unknown = await resp.json()
    return res.status(200).json({ ok: true, cloudinary: json })
  } catch {
    // Best-effort: não propaga erro de cleanup
    return res.status(500).json({ ok: false, error: 'Erro de rede ou inesperado' })
  }
}
