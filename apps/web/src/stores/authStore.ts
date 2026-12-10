import { create } from 'zustand'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { isRecord } from '@/lib/guards'
import { env } from '@/env'

// Enums explícitos para evitar strings soltas
export type NivelUsuario = 'OBSERVADOR' | 'FISCAL' | 'GUARDIAO'

// Tipo espelho exato da tabela `usuarios` — usado para narrowing seguro
export interface Usuario {
  id: string
  municipio_id: string
  telefone: string
  nickname: string
  consentimento_lgpd: boolean
  consentimento_at: string | null
  nivel: NivelUsuario
  total_chamados: number
  total_resolvidos: number
  criado_em: string
}

// Type guard: valida em runtime que o objeto vindo do banco tem a shape esperada
function isUsuario(value: unknown): value is Usuario {
  if (!isRecord(value)) return false
  return (
    typeof value['id'] === 'string' &&
    typeof value['municipio_id'] === 'string' &&
    typeof value['telefone'] === 'string' &&
    typeof value['nickname'] === 'string' &&
    typeof value['consentimento_lgpd'] === 'boolean' &&
    (value['nivel'] === 'OBSERVADOR' ||
      value['nivel'] === 'FISCAL' ||
      value['nivel'] === 'GUARDIAO') &&
    typeof value['total_chamados'] === 'number' &&
    typeof value['total_resolvidos'] === 'number' &&
    typeof value['criado_em'] === 'string'
  )
}

function readMetadataString(user: User, key: string): string | null {
  const value = user.user_metadata?.[key]
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function fallbackNickname(user: User): string {
  const metadataNickname = readMetadataString(user, 'nickname')
  if (metadataNickname) return metadataNickname

  const emailPrefix = user.email?.split('@')[0] ?? 'usuario'
  const sanitized = emailPrefix.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 12)
  return `${sanitized || 'usuario'}_${user.id.slice(0, 8)}`
}

async function resolveMunicipioId(): Promise<string | null> {
  const { data, error } = await supabase
    .from('municipios')
    .select('id')
    .eq('slug', env.NEXT_PUBLIC_MUNICIPIO_SLUG)
    .single()

  if (error || !isRecord(data) || typeof data['id'] !== 'string') return null
  return data['id']
}

interface AuthState {
  user: User | null
  perfil: Usuario | null
  loading: boolean
}

interface AuthActions {
  setUser: (user: User | null) => void
  fetchPerfil: () => Promise<void>
  signOut: () => Promise<void>
}

export type AuthStore = AuthState & AuthActions

export const useAuthStore = create<AuthStore>((set, get) => ({
  // ── Estado inicial ─────────────────────────────────────────────
  user: null,
  perfil: null,
  loading: true,

  // ── Actions ───────────────────────────────────────────────────
  setUser: (user) => {
    set({ user })
    if (user) {
      // Carrega perfil assim que há um usuário autenticado
      void get().fetchPerfil()
    } else {
      // Limpa o perfil ao deslogar
      set({ perfil: null })
    }
  },

  fetchPerfil: async () => {
    const { user } = get()
    if (!user) return

    const { data, error } = await supabase
      .from('usuarios')
      .select(
        'id, municipio_id, telefone, nickname, consentimento_lgpd, consentimento_at, nivel, total_chamados, total_resolvidos, criado_em',
      )
      .eq('id', user.id)
      .maybeSingle()

    // Valida em runtime antes de persistir no store.
    if (!error && isUsuario(data)) {
      set({ perfil: data })
      return
    }

    if (error) {
      set({ perfil: null })
      return
    }

    const municipioId = await resolveMunicipioId()
    if (!municipioId) {
      set({ perfil: null })
      return
    }

    const { data: perfilCriado, error: perfilError } = await supabase
      .from('usuarios')
      .upsert(
        {
          id: user.id,
          municipio_id: municipioId,
          telefone: readMetadataString(user, 'telefone') ?? '',
          nickname: fallbackNickname(user),
          consentimento_lgpd: true,
          consentimento_at: new Date().toISOString(),
        },
        { onConflict: 'id' },
      )
      .select(
        'id, municipio_id, telefone, nickname, consentimento_lgpd, consentimento_at, nivel, total_chamados, total_resolvidos, criado_em',
      )
      .single()

    if (!perfilError && isUsuario(perfilCriado)) {
      set({ perfil: perfilCriado })
    } else {
      // Limpa dados sensíveis em caso de falha crítica (ex: credenciais revogadas no backend)
      set({ perfil: null })
    }
  },

  signOut: async () => {
    await supabase.auth.signOut()
    set({ user: null, perfil: null })
  },
}))
