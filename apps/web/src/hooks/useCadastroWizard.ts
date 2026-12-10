import { useCallback, useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { formatarTelefoneBrasil, type CadastroFormData } from '@/lib/schemas/auth'

// ── Passos do wizard de cadastro (UX separada, validação por passo) ──

export type CadastroStep = 'credenciais' | 'identidade' | 'consentimento' | 'sucesso'

export const CADASTRO_STEPS: Exclude<CadastroStep, 'sucesso'>[] = [
  'credenciais',
  'identidade',
  'consentimento',
]

const STORAGE_KEY = 'vozativa:cadastro_draft'

// ── Sub-schemas por passo (derivados do cadastroSchema completo) ──

const senhaMinimaMessage = 'Use uma senha com pelo menos 8 caracteres'

const credenciaisSchema = z
  .object({
    email: z.string().email({ message: 'E-mail inválido' }),
    senha: z.string().min(8, { message: senhaMinimaMessage }),
    confirmarSenha: z.string().min(1, { message: 'Confirme sua senha' }),
  })
  .refine((d) => d.senha === d.confirmarSenha, {
    path: ['confirmarSenha'],
    message: 'As senhas não conferem',
  })

const identidadeSchema = z.object({
  nickname: z
    .string()
    .min(3, { message: 'Nickname deve ter no mínimo 3 caracteres' })
    .max(20, { message: 'Nickname deve ter no máximo 20 caracteres' })
    .regex(/^[a-zA-Z0-9_]+$/, {
      message: 'Apenas letras, números e underscore são permitidos',
    }),
  telefone: z
    .string()
    .regex(/^\+55\d{10,11}$/, {
      message: 'Telefone inválido. Use o formato +5545999110001',
    }),
})

const consentimentoSchema = z.object({
  consentimentoLgpd: z.literal(true, {
    errorMap: () => ({
      message: 'Você precisa aceitar os termos para continuar',
    }),
  }),
})

export type CredenciaisData = z.infer<typeof credenciaisSchema>
export type IdentidadeData = z.infer<typeof identidadeSchema>
export type ConsentimentoData = z.infer<typeof consentimentoSchema>

type DraftSnapshot = Pick<CadastroFormData, 'email' | 'senha' | 'confirmarSenha' | 'nickname' | 'telefone' | 'consentimentoLgpd'>

function loadDraft(): Partial<DraftSnapshot> | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    return parsed as Partial<DraftSnapshot>
  } catch {
    return null
  }
}

function saveDraft(data: Partial<DraftSnapshot>) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // storage bloqueado
  }
}

function clearDraft() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // storage bloqueado
  }
}

// ── Hook do wizard ──

export interface UseCadastroWizardReturn {
  step: CadastroStep
  stepIndex: number
  progress: number
  goToStep: (step: CadastroStep) => void
  next: () => void
  back: () => void
  forms: {
    credenciais: ReturnType<typeof useForm<CredenciaisData>>
    identidade: ReturnType<typeof useForm<IdentidadeData>>
    consentimento: ReturnType<typeof useForm<ConsentimentoData>>
  }
  compilePayload: () => CadastroFormData
  finalize: () => void
}

export function useCadastroWizard(): UseCadastroWizardReturn {
  const [step, setStep] = useState<CadastroStep>('credenciais')

  const draft = useMemo(() => loadDraft(), [])

  // Form riêng từng passo, mỗi form tự valid mode onTouched.
  const credenciais = useForm<CredenciaisData>({
    resolver: zodResolver(credenciaisSchema),
    mode: 'onTouched',
    defaultValues: {
      email: draft?.email,
      senha: draft?.senha,
      confirmarSenha: draft?.confirmarSenha,
    },
  })

  const identidade = useForm<IdentidadeData>({
    resolver: zodResolver(identidadeSchema),
    mode: 'onTouched',
    defaultValues: {
      nickname: draft?.nickname,
      telefone: draft?.telefone,
    },
  })

  const consentimento = useForm<ConsentimentoData>({
    resolver: zodResolver(consentimentoSchema),
    mode: 'onChange',
    defaultValues: {
      consentimentoLgpd: draft?.consentimentoLgpd,
    },
  })

  // Persiste progresso de formulário combinado sempre que algum muda.
  useEffect(() => {
    const subCred = credenciais.watch((v) =>
      saveDraft({ ...(loadDraft() ?? {}), ...v } as Partial<DraftSnapshot>),
    )
    const subId = identidade.watch((v) =>
      saveDraft({
        ...(loadDraft() ?? {}),
        ...v,
        telefone: v.telefone ? formatarTelefoneBrasil(String(v.telefone)) : v.telefone,
      } as Partial<DraftSnapshot>),
    )
    const subCons = consentimento.watch((v) =>
      saveDraft({ ...(loadDraft() ?? {}), ...v } as Partial<DraftSnapshot>),
    )
    return () => {
      subCred.unsubscribe()
      subId.unsubscribe()
      subCons.unsubscribe()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const stepIndex = CADASTRO_STEPS.indexOf(step as Exclude<CadastroStep, 'sucesso'>)
  // Cada passo preenchido avança 25 pts (1/4). Sucesso = 100% no final.
  // Evita a UI confusa de "100% mas faltava ainda submit".
  const progress =
    step === 'sucesso'
      ? 100
      : (CADASTRO_STEPS.length === 0
          ? 0
          : ((stepIndex + 1) / (CADASTRO_STEPS.length + 1)) * 100)

  const goToStep = useCallback((s: CadastroStep) => setStep(s), [])

  const next = useCallback(() => {
    setStep((cur) => {
      if (cur === 'credenciais') return 'identidade'
      if (cur === 'identidade') return 'consentimento'
      if (cur === 'consentimento') return 'sucesso'
      return cur
    })
  }, [])

  const back = useCallback(() => {
    setStep((cur) => {
      if (cur === 'identidade') return 'credenciais'
      if (cur === 'consentimento') return 'identidade'
      return cur
    })
  }, [])

  const compilePayload = useCallback((): CadastroFormData => {
    const c = credenciais.getValues()
    const i = identidade.getValues()
    const co = consentimento.getValues()
    return {
      email: c.email,
      senha: c.senha,
      confirmarSenha: c.confirmarSenha,
      nickname: i.nickname,
      telefone: i.telefone,
      consentimentoLgpd: co.consentimentoLgpd,
    }
  }, [credenciais, identidade, consentimento])

  const finalize = useCallback(() => {
    clearDraft()
  }, [])

  return {
    step,
    stepIndex,
    progress,
    goToStep,
    next,
    back,
    forms: { credenciais, identidade, consentimento },
    compilePayload,
    finalize,
  }
}