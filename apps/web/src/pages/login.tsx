import Head from 'next/head'
import NextLink from 'next/link'
import { useRouter } from 'next/router'
import {
  Alert,
  AlertIcon,
  Box,
  Button,
  HStack,
  Link,
  Text,
  VStack,
} from '@chakra-ui/react'
import { AuthErrorAlert, AuthEmailField, AuthPasswordField } from '@/components/AuthFields'
import { useAuthForm } from '@/hooks/useAuthForm'
import { AuthLayout } from '@/components/AuthLayout'
import { getQueryParam, getSafeRedirect } from '@/lib/guards'
import { loginSchema, type LoginFormData } from '@/lib/schemas/auth'
import { supabase } from '@/lib/supabase'

export default function LoginPage() {
  const router = useRouter()
  const redirectTo = getSafeRedirect(router.query['redirect'])
  const senhaAtualizada = getQueryParam(router.query['senha_atualizada']) === '1'
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    formError,
  } = useAuthForm<LoginFormData>({
    schema: loginSchema,
    onSubmit: async (data, setFormError) => {
      const { error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.senha,
      })

      if (error) {
        setFormError('E-mail ou senha inválidos.')
        return
      }

      // @supabase/ssr grava a sessão no cookie de forma assíncrona. Navegar
      // com router.replace (SPA) pode disparar a checagem de auth do
      // middleware antes dessa escrita terminar, deslogando quem acabou de
      // entrar. window.location.assign força uma navegação completa,
      // garantindo que o middleware receba o cookie já gravado em vez de
      // reaproveitar uma requisição em voo.
      window.location.assign(redirectTo)
    },
  })

  return (
    <>
      <Head>
        <title>Login — Voz Ativa</title>
        <meta name="description" content="Acesse sua conta para acompanhar seus chamados" />
      </Head>

      <AuthLayout
        title="Acesse sua conta"
        subtitle="Entre para registrar demandas e acompanhar respostas da prefeitura."
        voltarPara="/"
      >
        <Box as="form" onSubmit={handleSubmit} noValidate>
          <VStack spacing={5} align="stretch">
            {senhaAtualizada ? (
              <Alert status="success" borderRadius="control">
                <AlertIcon />
                Senha atualizada. Entre com sua nova senha.
              </Alert>
            ) : null}

            <AuthErrorAlert error={formError} />
            <AuthEmailField register={register} errors={errors} />
            <AuthPasswordField register={register} errors={errors} />

            <HStack justify="flex-end">
              <Link as={NextLink} href="/recuperar-senha" color="brand.500" fontSize="sm" fontWeight="700">
                Esqueci minha senha
              </Link>
            </HStack>

            <Button type="submit" size="lg" width="full" isLoading={isSubmitting} loadingText="Entrando...">
              Entrar
            </Button>

            <Text color="#6b7280" fontSize="sm" textAlign="center">
              Ainda não tem conta?{' '}
              <Link as={NextLink} href="/cadastro" color="brand.500" fontWeight="700">
                Criar conta
              </Link>
            </Text>
          </VStack>
        </Box>
      </AuthLayout>
    </>
  )
}
