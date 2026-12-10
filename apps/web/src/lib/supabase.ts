import { createBrowserClient } from '@supabase/ssr'
import { env } from '@/env'

// Singleton pattern: instância única reutilizada em todo o app client-side
export const supabase = createBrowserClient(
  env.NEXT_PUBLIC_SUPABASE_URL,
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
)
