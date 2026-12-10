import { create } from 'zustand'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { isRecord } from '@/lib/guards'

export type RoleAdmin = 'OPERADOR' | 'GESTOR' | 'SUPERADMIN'

export interface Admin {
  id: string
  municipio_id: string
  nome: string
  role: RoleAdmin
  ativo: boolean
  senha_provisoria: boolean
  criado_em: string
}

function isAdmin(value: unknown): value is Admin {
  if (!isRecord(value)) return false
  return (
    typeof value['id'] === 'string' &&
    typeof value['municipio_id'] === 'string' &&
    typeof value['nome'] === 'string' &&
    (value['role'] === 'OPERADOR' ||
      value['role'] === 'GESTOR' ||
      value['role'] === 'SUPERADMIN') &&
    typeof value['ativo'] === 'boolean' &&
    typeof value['senha_provisoria'] === 'boolean' &&
    typeof value['criado_em'] === 'string'
  )
}

interface AdminAuthState {
  admin: User | null
  perfil: Admin | null
  loading: boolean
}

interface AdminAuthActions {
  setAdmin: (admin: User | null) => void
  fetchPerfil: () => Promise<void>
  signOut: () => Promise<void>
}

export type AdminAuthStore = AdminAuthState & AdminAuthActions

export const useAdminAuthStore = create<AdminAuthStore>((set, get) => ({
  admin: null,
  perfil: null,
  loading: true,

  setAdmin: (admin) => {
    set({ admin })
    if (admin) {
      void get().fetchPerfil()
    } else {
      set({ perfil: null, loading: false })
    }
  },

  fetchPerfil: async () => {
    const { admin } = get()
    if (!admin) {
      set({ loading: false })
      return
    }

    set({ loading: true })

    const { data, error } = await supabase
      .from('admins')
      .select('id, municipio_id, nome, role, ativo, senha_provisoria, criado_em')
      .eq('id', admin.id)
      .single()

    if (!error && isAdmin(data)) {
      set({ perfil: data, loading: false })
    } else {
      set({ perfil: null, loading: false })
    }
  },

  signOut: async () => {
    await supabase.auth.signOut()
    set({ admin: null, perfil: null, loading: false })
  },
}))
