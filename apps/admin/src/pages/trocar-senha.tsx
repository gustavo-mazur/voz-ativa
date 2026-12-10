// apps/admin/src/pages/trocar-senha.tsx
import Head from 'next/head'
import { useRouter } from 'next/router'
import {
  Box, Button, Container, FormControl, FormErrorMessage, FormLabel,
  Heading, Input, Text, useToast, VStack,
} from '@chakra-ui/react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { useAdminAuthStore } from '@/stores/adminAuthStore'

const schema = z
  .object({
    senha: z.string().min(8, 'Mínimo 8 caracteres'),
    confirmar: z.string().min(8, 'Mínimo 8 caracteres'),
  })
  .refine((d) => d.senha === d.confirmar, {
    path: ['confirmar'],
    message: 'As senhas não conferem',
  })
type FormData = z.infer<typeof schema>

export default function TrocarSenhaPage() {
  const router = useRouter()
  const toast = useToast()
  const fetchPerfil = useAdminAuthStore((s) => s.fetchPerfil)
  const {
    register, handleSubmit, setError,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: FormData) => {
    const { error } = await supabase.auth.updateUser({ password: data.senha })
    if (error) {
      setError('root', { message: 'Não foi possível trocar a senha. Tente novamente.' })
      return
    }
    const { error: rpcError } = await supabase.rpc('marcar_senha_trocada')
    if (rpcError) {
      setError('root', { message: 'Senha trocada, mas houve um erro. Recarregue a página.' })
      return
    }
    await fetchPerfil()
    toast({ title: 'Senha atualizada com sucesso.', status: 'success', duration: 4000 })
    void router.replace('/')
  }

  return (
    <>
      <Head><title>Trocar senha — Voz Ativa</title></Head>
      <Box minH="100vh" bg="gray.50" display="flex" alignItems="center">
        <Container maxW="sm" py={12} bg="white" shadow="sm" borderRadius="md">
          <VStack spacing={8} align="stretch">
            <Heading as="h1" size="lg" textAlign="center">Defina sua senha</Heading>
            <Box as="form" onSubmit={handleSubmit(onSubmit)} noValidate>
              <VStack spacing={4} align="stretch">
                <Text color="gray.600" textAlign="center" fontSize="sm">
                  Por segurança, crie uma nova senha para continuar.
                </Text>
                {errors.root ? (
                  <Text color="red.500" fontSize="sm" textAlign="center">{errors.root.message}</Text>
                ) : null}
                <FormControl isInvalid={!!errors.senha} isRequired>
                  <FormLabel htmlFor="senha">Nova senha</FormLabel>
                  <Input id="senha" type="password" autoComplete="new-password"
                    placeholder="Mínimo 8 caracteres" {...register('senha')} />
                  <FormErrorMessage>{errors.senha?.message}</FormErrorMessage>
                </FormControl>
                <FormControl isInvalid={!!errors.confirmar} isRequired>
                  <FormLabel htmlFor="confirmar">Confirmar senha</FormLabel>
                  <Input id="confirmar" type="password" autoComplete="new-password"
                    placeholder="Repita a senha" {...register('confirmar')} />
                  <FormErrorMessage>{errors.confirmar?.message}</FormErrorMessage>
                </FormControl>
                <Button type="submit" colorScheme="blue" width="full"
                  isLoading={isSubmitting} loadingText="Salvando...">
                  Salvar nova senha
                </Button>
              </VStack>
            </Box>
          </VStack>
        </Container>
      </Box>
    </>
  )
}
