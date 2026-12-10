// apps/admin/src/pages/login.tsx
import Head from 'next/head'
import { useRouter } from 'next/router'
import { useEffect } from 'react'
import {
  Box, Button, Flex, FormControl, FormErrorMessage, FormLabel,
  Heading, HStack, Icon, Input, InputGroup, InputLeftElement, Text, VStack,
} from '@chakra-ui/react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Mail, Lock, TriangleAlert, MapPin } from 'lucide-react'
import { z } from 'zod'
import { UtfprBadge } from '@/components/UtfprBadge'
import { supabase } from '@/lib/supabase'
import { useAdminAuthStore } from '@/stores/adminAuthStore'

const loginSchema = z.object({
  email: z.string().email('E-mail inválido'),
  senha: z.string().min(1, 'Informe a senha'),
})
type LoginFormData = z.infer<typeof loginSchema>

/** Marca "VA" — mesmo monograma da sidebar do painel (brand.500 + glow),
 *  reaproveitado aqui pra identidade consistente entre login e app logado.
 */
function Wordmark({ size = 40 }: { size?: number }) {
  return (
    <HStack spacing={3}>
      <Flex
        w={`${size}px`}
        h={`${size}px`}
        borderRadius="lg"
        bg="brand.500"
        color="white"
        align="center"
        justify="center"
        fontFamily="mono"
        fontWeight={800}
        fontSize={size >= 48 ? 'lg' : 'sm'}
        flexShrink={0}
        boxShadow="inset 0 1px 0 rgba(255,255,255,0.25), 0 8px 20px rgba(26,86,219,0.5)"
      >
        VA
      </Flex>
      <Box>
        <Text color="white" fontWeight={700} fontSize="md" letterSpacing="-0.01em" lineHeight={1.2}>
          Voz Ativa
        </Text>
        <Text color="whiteAlpha.600" fontSize="xs">
          Painel da Prefeitura
        </Text>
      </Box>
    </HStack>
  )
}

export default function LoginPage() {
  const router = useRouter()
  const setAdmin = useAdminAuthStore((s) => s.setAdmin)
  const admin = useAdminAuthStore((s) => s.admin)

  useEffect(() => {
    if (admin) {
      const redirect = typeof router.query.redirect === 'string' ? router.query.redirect : '/'
      void router.replace(redirect)
    }
  }, [admin, router])

  const {
    register, handleSubmit, setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({ resolver: zodResolver(loginSchema) })

  const onSubmit = async (data: LoginFormData) => {
    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.senha,
    })
    if (error || !authData.user) {
      setError('root', { message: 'E-mail ou senha inválidos.' })
      return
    }

    const { data: isAdmin, error: adminError } = await supabase.rpc('check_is_admin', {
      user_id: authData.user.id,
    })
    if (adminError || !isAdmin) {
      await supabase.auth.signOut()
      setError('root', { message: 'Esse e-mail não tem acesso ao painel da prefeitura.' })
      return
    }

    setAdmin(authData.user)
    const redirect = typeof router.query.redirect === 'string' ? router.query.redirect : '/'
    void router.replace(redirect)
  }

  return (
    <>
      <Head><title>Login Painel — Voz Ativa</title></Head>
      <Flex minH="100vh" direction={{ base: 'column', md: 'row' }}>
        {/* Painel institucional — some em telas estreitas (o essencial da marca
            já aparece compacto no topo do formulário). O grid fino e os pins
            fazem referência direta ao mapa de chamados, o coração do produto. */}
        <Flex
          display={{ base: 'none', md: 'flex' }}
          direction="column"
          justify="space-between"
          w="44%"
          minW="420px"
          p={10}
          position="relative"
          overflow="hidden"
          bgGradient="linear(to-br, ink.700, ink.900)"
        >
          <Box
            position="absolute"
            inset={0}
            zIndex={0}
            opacity={0.5}
            backgroundImage="linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)"
            backgroundSize="34px 34px"
          />
          <Box
            position="absolute"
            inset={0}
            zIndex={0}
            bgGradient="radial(ellipse at 15% 10%, rgba(26,86,219,0.35), transparent 55%)"
          />
          <Icon
            as={MapPin}
            position="absolute"
            zIndex={0}
            top="22%"
            right="18%"
            boxSize={9}
            color="whiteAlpha.200"
            transform="rotate(-8deg)"
          />
          <Icon
            as={MapPin}
            position="absolute"
            zIndex={0}
            bottom="30%"
            right="30%"
            boxSize={6}
            color="whiteAlpha.100"
            transform="rotate(12deg)"
          />
          <Icon
            as={MapPin}
            position="absolute"
            zIndex={0}
            top="55%"
            right="8%"
            boxSize={5}
            color="whiteAlpha.200"
            transform="rotate(4deg)"
          />

          <Box position="relative" zIndex={1}>
            <Wordmark size={48} />
          </Box>

          <Box position="relative" zIndex={1} maxW="360px">
            <Heading
              as="p"
              color="white"
              fontSize="2xl"
              fontWeight={700}
              letterSpacing="-0.02em"
              lineHeight={1.3}
              sx={{ textWrap: 'balance' }}
            >
              O mapa da cidade, atualizado por quem vive nela.
            </Heading>
            <Text color="whiteAlpha.700" fontSize="sm" lineHeight={1.6} mt={4}>
              Cada chamado registrado no Voz Ativa chega até aqui — sua tela de
              triagem, resposta e acompanhamento dos problemas urbanos de
              Santa Helena.
            </Text>
          </Box>

          <Box position="relative" zIndex={1}>
            <UtfprBadge width={168} />
          </Box>
        </Flex>

        {/* Formulário — superfície branca simples, sem card flutuando por
            cima dela: a própria metade da tela já cumpre esse papel. */}
        <Flex flex={1} align="center" justify="center" bg="white" px={6} py={12}>
          <Box w="full" maxW="360px">
            <Box display={{ base: 'block', md: 'none' }} mb={8}>
              <Wordmark size={40} />
            </Box>

            <Heading as="h1" size="lg" color="gray.900" letterSpacing="-0.02em">
              Acesso Restrito
            </Heading>
            <Text color="gray.500" fontSize="sm" mt={2} mb={8}>
              Entre com seu e-mail corporativo para gerenciar os chamados da
              prefeitura.
            </Text>

            <Box as="form" onSubmit={handleSubmit(onSubmit)} noValidate>
              <VStack spacing={5} align="stretch">
                {errors.root ? (
                  <HStack
                    bg="red.50"
                    color="red.700"
                    borderRadius="lg"
                    px={3}
                    py={2.5}
                    spacing={2}
                    align="start"
                  >
                    <Icon as={TriangleAlert} boxSize={4} mt={0.5} flexShrink={0} />
                    <Text fontSize="sm">{errors.root.message}</Text>
                  </HStack>
                ) : null}

                <FormControl isInvalid={!!errors.email} isRequired>
                  <FormLabel htmlFor="email" fontSize="sm" fontWeight="600" color="gray.700">
                    E-mail corporativo
                  </FormLabel>
                  <InputGroup>
                    <InputLeftElement pointerEvents="none" h="48px">
                      <Icon as={Mail} boxSize={4} color="gray.400" />
                    </InputLeftElement>
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      placeholder="servidor@prefeitura.gov.br"
                      h="48px"
                      borderRadius="control"
                      bg="gray.50"
                      borderColor="gray.300"
                      _hover={{ borderColor: 'gray.400' }}
                      _focusVisible={{ bg: 'white', borderColor: 'brand.500', borderWidth: '2px' }}
                      {...register('email')}
                    />
                  </InputGroup>
                  <FormErrorMessage>{errors.email?.message}</FormErrorMessage>
                </FormControl>

                <FormControl isInvalid={!!errors.senha} isRequired>
                  <FormLabel htmlFor="senha" fontSize="sm" fontWeight="600" color="gray.700">
                    Senha
                  </FormLabel>
                  <InputGroup>
                    <InputLeftElement pointerEvents="none" h="48px">
                      <Icon as={Lock} boxSize={4} color="gray.400" />
                    </InputLeftElement>
                    <Input
                      id="senha"
                      type="password"
                      autoComplete="current-password"
                      placeholder="Sua senha"
                      h="48px"
                      borderRadius="control"
                      bg="gray.50"
                      borderColor="gray.300"
                      _hover={{ borderColor: 'gray.400' }}
                      _focusVisible={{ bg: 'white', borderColor: 'brand.500', borderWidth: '2px' }}
                      {...register('senha')}
                    />
                  </InputGroup>
                  <FormErrorMessage>{errors.senha?.message}</FormErrorMessage>
                </FormControl>

                <Button
                  type="submit"
                  colorScheme="brand"
                  width="full"
                  h="48px"
                  borderRadius="control"
                  isLoading={isSubmitting}
                  loadingText="Entrando..."
                >
                  Entrar
                </Button>
              </VStack>
            </Box>

            <Box display={{ base: 'flex', md: 'none' }} justifyContent="center" mt={10}>
              <UtfprBadge width={128} />
            </Box>
          </Box>
        </Flex>
      </Flex>
    </>
  )
}
