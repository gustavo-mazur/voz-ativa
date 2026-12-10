import { createBrowserClient } from '@supabase/ssr'
import { env } from '@/env'
import { ADMIN_AUTH_COOKIE_NAME } from './authCookie'

// Singleton: instância única reutilizada em todo o app admin client-side
export const supabase = createBrowserClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  { cookieOptions: { name: ADMIN_AUTH_COOKIE_NAME } },
)
