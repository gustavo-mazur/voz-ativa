import { describe, it, expect } from 'vitest'
import {
  cadastroSchema,
  formatarTelefoneBrasil,
  loginSchema,
  novaSenhaSchema,
  recuperarSenhaSchema,
} from './auth'
import { scoreParaUrgencia } from '../../../../../supabase/functions/clustering/scoring'

describe('Auth Schemas (Zod)', () => {
  describe('cadastroSchema', () => {
    const validPayload = {
      email: 'teste@urbana.com',
      senha: 'Senha123!',
      confirmarSenha: 'Senha123!',
      nickname: 'joao_123',
      telefone: '+5545999110001',
      consentimentoLgpd: true,
    }

    it('deve validar um payload correto com senha', () => {
      expect(cadastroSchema.safeParse(validPayload).success).toBe(true)
    })

    it('deve rejeitar email invalido', () => {
      const result = cadastroSchema.safeParse({
        ...validPayload,
        email: 'email-invalido',
      })
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe('E-mail inválido')
      }
    })

    it('deve rejeitar senha curta', () => {
      const result = cadastroSchema.safeParse({
        ...validPayload,
        senha: '1234567',
        confirmarSenha: '1234567',
      })
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe(
          'Use uma senha com pelo menos 8 caracteres',
        )
      }
    })

    it('deve rejeitar senhas diferentes', () => {
      const result = cadastroSchema.safeParse({
        ...validPayload,
        confirmarSenha: 'Outra123!',
      })
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues.at(-1)?.message).toBe(
          'As senhas não conferem',
        )
      }
    })

    it('deve rejeitar nickname curto ou com caracteres invalidos', () => {
      expect(
        cadastroSchema.safeParse({ ...validPayload, nickname: 'jo' }).success,
      ).toBe(false)
      expect(
        cadastroSchema.safeParse({ ...validPayload, nickname: 'joao silva' })
          .success,
      ).toBe(false)
    })

    it('deve rejeitar nickname longo', () => {
      expect(
        cadastroSchema.safeParse({
          ...validPayload,
          nickname: 'nickname_com_mais_de_20_chars',
        }).success,
      ).toBe(false)
    })

    it('deve rejeitar telefone mal formatado', () => {
      expect(
        cadastroSchema.safeParse({ ...validPayload, telefone: '45999110001' })
          .success,
      ).toBe(false)
    })

    it('deve exigir o consentimento da LGPD', () => {
      expect(
        cadastroSchema.safeParse({ ...validPayload, consentimentoLgpd: false })
          .success,
      ).toBe(false)
    })
  })

  describe('loginSchema', () => {
    it('deve validar email e senha', () => {
      expect(
        loginSchema.safeParse({ email: 'teste@urbana.com', senha: 'Senha123!' })
          .success,
      ).toBe(true)
    })

    it('deve rejeitar email invalido', () => {
      expect(
        loginSchema.safeParse({ email: 'email-invalido', senha: 'Senha123!' })
          .success,
      ).toBe(false)
    })

    it('deve exigir senha preenchida', () => {
      const result = loginSchema.safeParse({
        email: 'teste@urbana.com',
        senha: '',
      })
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0]?.message).toBe('Informe sua senha')
      }
    })
  })

  describe('recuperarSenhaSchema', () => {
    it('deve validar email', () => {
      expect(
        recuperarSenhaSchema.safeParse({ email: 'teste@urbana.com' }).success,
      ).toBe(true)
    })

    it('deve rejeitar email invalido', () => {
      expect(
        recuperarSenhaSchema.safeParse({ email: 'email-invalido' }).success,
      ).toBe(false)
    })
  })

  describe('novaSenhaSchema', () => {
    it('deve validar senha e confirmacao', () => {
      expect(
        novaSenhaSchema.safeParse({
          senha: 'Senha123!',
          confirmarSenha: 'Senha123!',
        }).success,
      ).toBe(true)
    })

    it('deve rejeitar senha curta', () => {
      expect(
        novaSenhaSchema.safeParse({
          senha: '1234567',
          confirmarSenha: '1234567',
        }).success,
      ).toBe(false)
    })

    it('deve rejeitar senhas diferentes', () => {
      expect(
        novaSenhaSchema.safeParse({
          senha: 'Senha123!',
          confirmarSenha: 'Outra123!',
        }).success,
      ).toBe(false)
    })
  })

  describe('formatarTelefoneBrasil', () => {
    it('deve converter telefone local para formato E.164 brasileiro', () => {
      expect(formatarTelefoneBrasil('(45) 99911-0001')).toBe('+5545999110001')
    })

    it('deve preservar telefone que ja possui DDI 55', () => {
      expect(formatarTelefoneBrasil('+55 45 99911-0001')).toBe('+5545999110001')
    })

    it('deve lidar com DDD 55 sem DDI', () => {
      expect(formatarTelefoneBrasil('55999110001')).toBe('+5555999110001')
    })

    it('deve lidar com DDD 55 ja contendo DDI 55', () => {
      expect(formatarTelefoneBrasil('5555999110001')).toBe('+5555999110001')
    })
  })

  describe('scoreParaUrgencia', () => {
    it('deve mapear score para NORMAL, ATENCAO e CRITICO', () => {
      expect(scoreParaUrgencia(29)).toBe('NORMAL')
      expect(scoreParaUrgencia(30)).toBe('ATENCAO')
      expect(scoreParaUrgencia(70)).toBe('ATENCAO')
      expect(scoreParaUrgencia(71)).toBe('CRITICO')
    })
  })
})
