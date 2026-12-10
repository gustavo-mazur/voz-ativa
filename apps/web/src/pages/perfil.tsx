import Head from 'next/head'
import NextLink from 'next/link'
import { useRouter } from 'next/router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Avatar,
  Box,
  Button,
  Center,
  Collapse,
  Container,
  Divider,
  FormControl,
  FormLabel,
  FormErrorMessage,
  Heading,
  HStack,
  Icon,
  Input,
  SimpleGrid,
  Skeleton,
  SkeletonCircle,
  Text,
  VStack,
  useToast,
} from '@chakra-ui/react'
import { ChevronRight, LogOut, Pencil, UserX } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import { AppHeader } from '@/components/ui/AppHeader'
import { EmptyState } from '@/components/ui/EmptyState'
import { BarraProgressao } from '@/components/BarraProgressao'
import { supabase } from '@/lib/supabase'
import { perfilSchema, formatarTelefoneBrasil, type PerfilFormData } from '@/lib/schemas/auth'

function StatCard({ value, label }: { value: number; label: string }) {
  return (
    <Box
      bg="white"
      borderWidth="1px"
      borderColor="gray.100"
      borderRadius="card"
      boxShadow="sm"
      py={5}
      textAlign="center"
    >
      <Text fontSize="2xl" fontWeight="bold" lineHeight="1">
        {value}
      </Text>
      <Text fontSize="sm" color="gray.500" mt={1}>
        {label}
      </Text>
    </Box>
  )
}

export default function PerfilPage() {
  const router = useRouter()
  const { perfil, loading, signOut, fetchPerfil } = useAuthStore()
  const toast = useToast()
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PerfilFormData>({
    resolver: zodResolver(perfilSchema),
    values: {
      nickname: perfil?.nickname ?? '',
      telefone: perfil?.telefone ?? '',
    },
  })

  const onSubmitPerfil = async (data: PerfilFormData) => {
    if (!perfil) return
    const { error } = await supabase
      .from('usuarios')
      .update({ nickname: data.nickname, telefone: data.telefone })
      .eq('id', perfil.id)

    if (error) {
      toast({ title: 'Erro ao salvar', description: error.message, status: 'error', duration: 5000, isClosable: true })
      return
    }
    await fetchPerfil()
    toast({ title: 'Dados atualizados!', status: 'success', duration: 3000, isClosable: true })
    setIsEditOpen(false)
  }

  const handleSignOut = async () => {
    setIsSigningOut(true)
    await signOut()
    void router.push('/login')
  }

  if (loading) {
    // Skeleton espelhando o layout real — sem spinner no meio do conteúdo
    return (
      <>
        <AppHeader titulo="Perfil" larguraConteudo="sm" />
        <Container maxW="sm" pt={5}>
          <VStack spacing={6} align="stretch">
            <Box bg="white" borderWidth="1px" borderColor="gray.100" borderRadius="card" boxShadow="sm" p={6}>
              <VStack spacing={4}>
                <SkeletonCircle size="24" />
                <Skeleton height="24px" width="140px" />
                <Skeleton height="20px" width="120px" borderRadius="full" />
                <Skeleton height="8px" width="100%" borderRadius="full" />
              </VStack>
            </Box>
            <SimpleGrid columns={2} spacing={4}>
              <Skeleton height="88px" borderRadius="card" />
              <Skeleton height="88px" borderRadius="card" />
            </SimpleGrid>
            <Skeleton height="112px" borderRadius="card" />
          </VStack>
        </Container>
      </>
    )
  }

  if (!perfil) {
    return (
      <>
        <AppHeader titulo="Perfil" larguraConteudo="sm" />
        <Center minH="60dvh">
          <EmptyState
            icon={UserX}
            title="Não encontramos seu perfil"
            description="Sua sessão pode ter expirado. Entre de novo para acessar seus dados e chamados."
            action={
              <Button as={NextLink} href="/login" colorScheme="brand" size="md">
                Fazer login
              </Button>
            }
          />
        </Center>
      </>
    )
  }

  return (
    <>
      <Head>
        <title>Perfil — Voz Ativa</title>
        <meta name="description" content="Seus dados e histórico de chamados" />
      </Head>

      <AppHeader titulo="Perfil" larguraConteudo="sm" />

      <Box minH="100dvh">
        <Container
          maxW="sm"
          pt={5}
          pb="calc(env(safe-area-inset-bottom, 0px) + 96px)"
        >
          <VStack spacing={6} align="stretch">
            {/* Card de identidade */}
            <Box
              bg="white"
              borderWidth="1px"
              borderColor="gray.100"
              borderRadius="card"
              boxShadow="sm"
              p={6}
            >
              <VStack spacing={4}>
                <Avatar size="xl" name={perfil.nickname} bg="brand.500" color="white" />
                <Heading as="h2" size="lg" textAlign="center">
                  {perfil.nickname}
                </Heading>
                <BarraProgressao totalResolvidos={perfil.total_resolvidos} />
              </VStack>
            </Box>

            {/* Estatísticas */}
            <SimpleGrid columns={2} spacing={4}>
              <StatCard value={perfil.total_chamados} label="Chamados" />
              <StatCard value={perfil.total_resolvidos} label="Resolvidos" />
            </SimpleGrid>

            {/* Ações em lista */}
            <Box
              bg="white"
              borderWidth="1px"
              borderColor="gray.100"
              borderRadius="card"
              boxShadow="sm"
              overflow="hidden"
            >
              <Button
                variant="ghost"
                w="100%"
                justifyContent="space-between"
                h="auto"
                py={4}
                px={5}
                fontWeight="medium"
                color="gray.700"
                borderRadius="0"
                aria-expanded={isEditOpen}
                aria-controls="form-editar-dados"
                onClick={() => setIsEditOpen((prev) => !prev)}
              >
                <HStack spacing={3}>
                  <Icon as={Pencil} boxSize={5} />
                  <Text>Editar dados</Text>
                </HStack>
                <Icon
                  as={ChevronRight}
                  boxSize={5}
                  color="gray.500"
                  transform={isEditOpen ? 'rotate(90deg)' : 'none'}
                  transition="transform 0.2s ease-out"
                />
              </Button>

              <Collapse in={isEditOpen} animateOpacity>
                <Box
                  as="form"
                  id="form-editar-dados"
                  onSubmit={handleSubmit(onSubmitPerfil)}
                  px={5}
                  pb={5}
                >
                  <VStack spacing={4} align="stretch" pt={2}>
                    <FormControl isInvalid={!!errors.nickname}>
                      <FormLabel>Apelido</FormLabel>
                      <Input
                        placeholder="Seu apelido"
                        autoComplete="nickname"
                        {...register('nickname')}
                      />
                      <FormErrorMessage>{errors.nickname?.message}</FormErrorMessage>
                    </FormControl>
                    <FormControl isInvalid={!!errors.telefone}>
                      <FormLabel>Telefone</FormLabel>
                      <Input
                        placeholder="(00) 00000-0000"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel-national"
                        {...register('telefone', { setValueAs: formatarTelefoneBrasil })}
                      />
                      <FormErrorMessage>{errors.telefone?.message}</FormErrorMessage>
                    </FormControl>
                    <Button
                      type="submit"
                      variant="solid"
                      colorScheme="brand"
                      w="full"
                      minH="48px"
                      isLoading={isSubmitting}
                      loadingText="Salvando..."
                    >
                      Salvar alterações
                    </Button>
                  </VStack>
                </Box>
              </Collapse>

              <Divider borderColor="gray.100" />

              <Button
                id="btn-sair"
                variant="ghost"
                w="100%"
                justifyContent="flex-start"
                h="auto"
                py={4}
                px={5}
                fontWeight="medium"
                color="red.500"
                borderRadius="0"
                _hover={{ bg: 'red.50' }}
                isLoading={isSigningOut}
                loadingText="Saindo..."
                spinnerPlacement="start"
                onClick={() => void handleSignOut()}
              >
                <HStack spacing={3}>
                  <Icon as={LogOut} boxSize={5} />
                  <Text>Sair da conta</Text>
                </HStack>
              </Button>
            </Box>
          </VStack>
        </Container>
      </Box>
    </>
  )
}
