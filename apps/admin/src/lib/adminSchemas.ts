import { z } from 'zod'

export const criarAdminSchema = z.object({
  email: z.string().email('E-mail inválido'),
  nome: z.string().trim().min(2, 'Informe o nome'),
  role: z.enum(['OPERADOR', 'GESTOR']),
})

export type CriarAdminInput = z.infer<typeof criarAdminSchema>
