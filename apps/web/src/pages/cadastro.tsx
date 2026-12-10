import Head from 'next/head'
import NextLink from 'next/link'
import { useRouter } from 'next/router'
import { useState } from 'react'
import { Alert, AlertIcon, Button, Link, Text, VStack } from '@chakra-ui/react'
import { useCadastroWizard, CADASTRO_STEPS } from '@/hooks/useCadastroWizard'
import { CadastroWizardLayout } from '@/components/wizard/cadastro/CadastroWizardLayout'
import { CadastroStepCredenciais } from '@/components/wizard/cadastro/CadastroStepCredenciais'
import { CadastroStepIdentidade } from '@/components/wizard/cadastro/CadastroStepIdentidade'
import { CadastroStepConsentimento } from '@/components/wizard/cadastro/CadastroStepConsentimento'
import { CadastroStepSucesso } from '@/components/wizard/cadastro/CadastroStepSucesso'
import { env } from '@/env'
import { getSafeRedirect } from '@/lib/guards'
import { formatarTelefoneBrasil, type CadastroFormData } from '@/lib/schemas/auth'
import { supabase } from '@/lib/supabase'

const STEP_TITLES: Record<typeof CADASTRO_STEPS[number], { title: string; subtitle?: string }> = {
  credenciais: {
    title: 'Crie sua conta',
    subtitle: 'Comece pelo e-mail e senha. Dá pra mudar tudo depois.',
  },
  identidade: {
    title: 'Como a prefeitura vai te reconhecer',
    subtitle: 'Nickname e WhatsApp aparecem nos seus chamados.',
  },
  consentimento: {
    title: 'Última coisa — os termos',
    subtitle: 'A gente só guarda o essencial para te responder.',
  },
}

export default function CadastroPage() {
  const router = useRouter()
  const redirectTo = getSafeRedirect(router.query['redirect'])
  const wizard = useCadastroWizard()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const { step, stepIndex, progress, back, next } = wizard
  const { credenciais, identidade, consentimento } = wizard.forms

  // Erros inline de cada passo só aparecem após tocar, mas o bug-submit
  // mostra erros daquele passo agrupado.
  const onPrimary = async () => {
    setSubmitError(null)
    if (step === 'credenciais') {
      const ok = await credenciais.trigger()
      if (!ok) return
      next()
      return
    }
    if (step === 'identidade') {
      const ok = await identidade.trigger()
      if (!ok) return
      next()
      return
    }
    if (step === 'consentimento') {
      const ok = await consentimento.trigger()
      if (!ok) return
      await submitCadastro()
      return
    }
  }

  const submitCadastro = async () => {
    setSubmitting(true)
    setSubmitError(null)
    try {
      const payload: CadastroFormData = wizard.compilePayload()
      const { data: authData, error } = await supabase.auth.signUp({
        email: payload.email,
        password: payload.senha,
        options: {
          data: {
            nickname: payload.nickname,
            telefone: formatarTelefoneBrasil(payload.telefone),
            municipio_slug: env.NEXT_PUBLIC_MUNICIPIO_SLUG,
          },
        },
      })

      if (error) {
        setSubmitError('Não foi possível criar sua conta com esses dados.')
        return
      }

      if (!authData.session) {
        setSubmitError('Conta criada, mas não foi possível iniciar sua sessão. Tente fazer login.')
        return
      }

      wizard.finalize()
      // O passo de sucesso dá anchors de próximo clique. Se um redirect param
      // estiver na query (ex.: o user vinha de /novo-chamado), o botão primário
      // do sucesso leva direto lá; senão fallback para /novo-chamado.
      next()
    } finally {
      setSubmitting(false)
    }
  }

  // No passo de sucesso, não precisa de footer de ação — o link encaminha.
  // Garante também restore de step do draft em montagem (persistência).
  return (
    <>
      <Head>
        <title>Cadastro — Voz Ativa</title>
        <meta name="description" content="Crie sua conta para reportar problemas no seu município" />
      </Head>

      {step === 'sucesso' ? (
        <CadastroWizardLayout
          stepNumber={CADASTRO_STEPS.length}
          totalSteps={CADASTRO_STEPS.length}
          progress={progress}
          title="Conta criada"
          stepLabel="Concluído"
        >
          <CadastroStepSucesso
            nickname={identidade.getValues('nickname')}
            primaryHref={redirectTo === '/' || redirectTo === '/cadastro' ? '/novo-chamado' : redirectTo}
          />
        </CadastroWizardLayout>
      ) : (
        <CadastroWizardLayout
          stepNumber={stepIndex + 1}
          totalSteps={CADASTRO_STEPS.length}
          progress={progress}
          title={STEP_TITLES[step].title}
          subtitle={STEP_TITLES[step].subtitle}
          onBack={stepIndex === 0 ? () => router.push('/login') : () => {
            setSubmitError(null)
            back()
          }}
          backLabel={stepIndex === 0 ? 'Entrar' : 'Voltar'}
          footerActions={
            <VStack spacing={3} align="stretch">
              {submitError ? (
                <Alert status="error" borderRadius="control">
                  <AlertIcon />
                  {submitError}
                </Alert>
              ) : null}

              <Button
                colorScheme="brand"
                size="lg"
                h="52px"
                borderRadius="control"
                fontWeight="bold"
                width="full"
                onClick={() => void onPrimary()}
                isLoading={submitting}
                loadingText="Criando conta..."
              >
                {step === 'consentimento' ? 'Criar conta' : 'Continuar'}
              </Button>

              {stepIndex === 0 ? (
                <Text color="gray.600" fontSize="sm" textAlign="center">
                  Já tem conta?{' '}
                  <Link as={NextLink} href="/login" color="brand.500" fontWeight="700">
                    Entrar
                  </Link>
                </Text>
              ) : null}
            </VStack>
          }
        >
          <VStack spacing={5} align="stretch">
              {step === 'credenciais' ? (
                <CadastroStepCredenciais register={credenciais.register} errors={credenciais.formState.errors} />
              ) : null}

              {step === 'identidade' ? (
                <CadastroStepIdentidade register={identidade.register} errors={identidade.formState.errors} />
              ) : null}

              {step === 'consentimento' ? (
                <CadastroStepConsentimento register={consentimento.register} errors={consentimento.formState.errors} />
              ) : null}
            </VStack>
        </CadastroWizardLayout>
      )}
    </>
  )
}