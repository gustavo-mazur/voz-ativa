import { z } from 'zod'

const telefoneRegex = /^\+55\d{10,11}$/
const senhaMinimaMessage = 'Use uma senha com pelo menos 8 caracteres'

const senhaSchema = z.string().min(8, { message: senhaMinimaMessage })

const senhaComConfirmacaoSchema = z
  .object({
    senha: senhaSchema,
    confirmarSenha: z.string().min(1, { message: 'Confirme sua senha' }),
  })
  .refine((data) => data.senha === data.confirmarSenha, {
    path: ['confirmarSenha'],
    message: 'As senhas não conferem',
  })

export const cadastroSchema = z
  .object({
    email: z.string().email({ message: 'E-mail inválido' }),
    nickname: z
      .string()
      .min(3, { message: 'Nickname deve ter no mínimo 3 caracteres' })
      .max(20, { message: 'Nickname deve ter no máximo 20 caracteres' })
      .regex(/^[a-zA-Z0-9_]+$/, {
        message: 'Apenas letras, números e underscore são permitidos',
      }),
    telefone: z.string().regex(telefoneRegex, {
      message: 'Telefone inválido. Use o formato +5545999110001',
    }),
    consentimentoLgpd: z.literal(true, {
      errorMap: () => ({
        message: 'Você precisa aceitar os termos para continuar',
      }),
    }),
  })
  .and(senhaComConfirmacaoSchema)

export const loginSchema = z.object({
  email: z.string().email({ message: 'E-mail inválido' }),
  senha: z.string().min(1, { message: 'Informe sua senha' }),
})

export const recuperarSenhaSchema = z.object({
  email: z.string().email({ message: 'E-mail inválido' }),
})

export const novaSenhaSchema = senhaComConfirmacaoSchema

export const perfilSchema = z.object({
  nickname: z
    .string()
    .min(3, { message: 'Nickname deve ter no mínimo 3 caracteres' })
    .max(20, { message: 'Nickname deve ter no máximo 20 caracteres' })
    .regex(/^[a-zA-Z0-9_]+$/, {
      message: 'Apenas letras, números e underscore são permitidos',
    }),
  telefone: z.string().regex(telefoneRegex, {
    message: 'Telefone inválido. Use o formato +5545999110001',
  }),
})

export type PerfilFormData = z.infer<typeof perfilSchema>

export type CadastroFormData = z.infer<typeof cadastroSchema>
export type LoginFormData = z.infer<typeof loginSchema>
export type RecuperarSenhaFormData = z.infer<typeof recuperarSenhaSchema>
export type NovaSenhaFormData = z.infer<typeof novaSenhaSchema>

export function formatarTelefoneBrasil(value: string): string {
  const digits = value.replace(/\D/g, '')
  if (digits.startsWith('55') && digits.length >= 12) {
    return `+${digits}`
  }
  return `+55${digits}`
}
