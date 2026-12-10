import Head from 'next/head'
import { useRouter } from 'next/router'
import {
  Alert,
  AlertIcon,
  Box,
  Button,
  FormControl,
  FormErrorMessage,
  FormLabel,
  Input,
  VStack,
} from '@chakra-ui/react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { AuthLayout } from '@/components/AuthLayout'
import { novaSenhaSchema, type NovaSenhaFormData } from '@/lib/schemas/auth'
import { supabase } from '@/lib/supabase'

export default function NovaSenhaPage() {
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NovaSenhaFormData>({
    resolver: zodResolver(novaSenhaSchema),
    mode: 'onTouched',
  })

  const onSubmit = async (data: NovaSenhaFormData) => {
    setFormError(null)

    const { error } = await supabase.auth.updateUser({ password: data.senha })

    if (error) {
      setFormError('Não foi possível atualizar sua senha. Solicite um novo link de recuperação.')
      return
    }

    await supabase.auth.signOut()
    void router.push('/login?senha_atualizada=1')
  }

  return (
    <>
      <Head>
        <title>Nova senha — Voz Ativa</title>
        <meta name="description" content="Defina uma nova senha para sua conta" />
      </Head>

      <AuthLayout title="Defina sua nova senha" subtitle="Escolha uma senha com pelo menos 8 caracteres para voltar a acessar sua conta.">
        <Box as="form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <VStack spacing={5} align="stretch">
            {formError ? (
              <Alert status="error" borderRadius="control">
                <AlertIcon />
                {formError}
              </Alert>
            ) : null}

            <FormControl isInvalid={!!errors.senha} isRequired>
              <FormLabel htmlFor="senha">Nova senha</FormLabel>
              <Input id="senha" type="password" autoComplete="new-password" placeholder="Mínimo 8 caracteres" {...register('senha')} />
              <FormErrorMessage>{errors.senha?.message}</FormErrorMessage>
            </FormControl>

            <FormControl isInvalid={!!errors.confirmarSenha} isRequired>
              <FormLabel htmlFor="confirmarSenha">Confirmar nova senha</FormLabel>
              <Input id="confirmarSenha" type="password" autoComplete="new-password" placeholder="Repita sua senha" {...register('confirmarSenha')} />
              <FormErrorMessage>{errors.confirmarSenha?.message}</FormErrorMessage>
            </FormControl>

            <Button type="submit" size="lg" width="full" isLoading={isSubmitting} loadingText="Atualizando...">
              Atualizar senha
            </Button>
          </VStack>
        </Box>
      </AuthLayout>
    </>
  )
}
