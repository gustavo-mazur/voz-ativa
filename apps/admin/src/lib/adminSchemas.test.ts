import { describe, it, expect } from 'vitest'
import { criarAdminSchema } from './adminSchemas'

describe('criarAdminSchema', () => {
  it('aceita dados válidos', () => {
    const r = criarAdminSchema.safeParse({
      email: 'novo@prefeitura.gov.br', nome: 'Novo Admin', role: 'OPERADOR',
    })
    expect(r.success).toBe(true)
  })

  it('rejeita e-mail inválido', () => {
    const r = criarAdminSchema.safeParse({ email: 'xxx', nome: 'Fulano', role: 'GESTOR' })
    expect(r.success).toBe(false)
  })

  it('rejeita papel SUPERADMIN', () => {
    const r = criarAdminSchema.safeParse({
      email: 'a@b.com', nome: 'Fulano', role: 'SUPERADMIN',
    })
    expect(r.success).toBe(false)
  })

  it('rejeita nome muito curto', () => {
    const r = criarAdminSchema.safeParse({ email: 'a@b.com', nome: 'A', role: 'GESTOR' })
    expect(r.success).toBe(false)
  })
})
