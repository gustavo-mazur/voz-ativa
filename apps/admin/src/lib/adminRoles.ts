// apps/admin/src/lib/adminRoles.ts
export interface PerfilPapel {
  role?: string | null
  ativo?: boolean | null
}

export function isSuperadminAtivo(perfil: PerfilPapel | null | undefined): boolean {
  return !!perfil && perfil.ativo === true && perfil.role === 'SUPERADMIN'
}
