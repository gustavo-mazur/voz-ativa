import Head from 'next/head'
import NextLink from 'next/link'
import {
  Alert,
  AlertIcon,
  Box,
  Button,
  Link,
  Text,
  VStack,
} from '@chakra-ui/react'
import { AuthErrorAlert, AuthEmailField } from '@/components/AuthFields'
import { useAuthForm } from '@/hooks/useAuthForm'
import { AuthLayout } from '@/components/AuthLayout'
import { recuperarSenhaSchema, type RecuperarSenhaFormData } from '@/lib/schemas/auth'
import { supabase } from '@/lib/supabase'

const successMessage = 'Se esse e-mail estiver cadastrado, enviaremos um link para redefinir sua senha.'

export default function RecuperarSenhaPage() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    formError,
    message,
  } = useAuthForm<RecuperarSenhaFormData>({
    schema: recuperarSenhaSchema,
    onSubmit: async (data, setFormError, setMessage) => {
      const redirectTo = `${window.location.origin}/nova-senha`
      const { error } = await supabase.auth.resetPasswordForEmail(data.email, { redirectTo })

      if (error) {
        setFormError('Não foi possível concluir agora. Tente novamente.')
        return
      }

      setMessage(successMessage)
    },
  })

  return (
    <>
      <Head>
        <title>Recuperar senha — Voz Ativa</title>
        <meta name="description" content="Receba um link para redefinir sua senha" />
      </Head>

      <AuthLayout
        title="Recupere sua senha"
        subtitle="Informe seu e-mail para receber um link seguro de redefinição."
        voltarPara="/login"
      >
        <Box as="form" onSubmit={handleSubmit} noValidate>
          <VStack spacing={5} align="stretch">
            {message ? (
              <Alert status="success" borderRadius="control">
                <AlertIcon />
                {message}
              </Alert>
            ) : null}

            <AuthErrorAlert error={formError} />
            <AuthEmailField register={register} errors={errors} />

            <Button type="submit" size="lg" width="full" isLoading={isSubmitting} loadingText="Enviando...">
              Enviar link de recuperação
            </Button>

            <Text color="#6b7280" fontSize="sm" textAlign="center">
              Lembrou sua senha?{' '}
              <Link as={NextLink} href="/login" color="brand.500" fontWeight="700">
                Entrar
              </Link>
            </Text>
          </VStack>
        </Box>
      </AuthLayout>
    </>
  )
}
