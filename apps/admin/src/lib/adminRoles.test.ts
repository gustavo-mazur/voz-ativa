// apps/admin/src/lib/adminRoles.test.ts
import { describe, it, expect } from 'vitest'
import { isSuperadminAtivo } from './adminRoles'

describe('isSuperadminAtivo', () => {
  it('true para SUPERADMIN ativo', () => {
    expect(isSuperadminAtivo({ role: 'SUPERADMIN', ativo: true })).toBe(true)
  })
  it('false para SUPERADMIN inativo', () => {
    expect(isSuperadminAtivo({ role: 'SUPERADMIN', ativo: false })).toBe(false)
  })
  it('false para outro papel', () => {
    expect(isSuperadminAtivo({ role: 'GESTOR', ativo: true })).toBe(false)
  })
  it('false para null', () => {
    expect(isSuperadminAtivo(null)).toBe(false)
  })
})
