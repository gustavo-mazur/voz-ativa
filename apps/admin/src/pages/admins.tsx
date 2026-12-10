// apps/admin/src/pages/admins.tsx
import Head from 'next/head'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import {
  Badge, Box, Button, Container, FormControl, FormErrorMessage, FormLabel,
  Heading, HStack, Input, Select, Table, Tbody, Td, Th, Thead, Tr,
  Text, useToast, VStack, Code,
} from '@chakra-ui/react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { AdminLayout } from '@/components/AdminLayout'
import { useAdminAuthStore } from '@/stores/adminAuthStore'
import { criarAdminSchema, type CriarAdminInput } from '@/lib/adminSchemas'

interface AdminRow {
  id: string
  nome: string
  email: string
  role: 'OPERADOR' | 'GESTOR' | 'SUPERADMIN'
  ativo: boolean
  criado_em: string
}

export default function AdminsPage() {
  const router = useRouter()
  const toast = useToast()
  const perfil = useAdminAuthStore((s) => s.perfil)
  const loading = useAdminAuthStore((s) => s.loading)
  const [rows, setRows] = useState<AdminRow[]>([])
  const [senhaGerada, setSenhaGerada] = useState<{ email: string; senha: string } | null>(null)

  const ehSuperadmin = perfil?.role === 'SUPERADMIN' && perfil?.ativo

  useEffect(() => {
    if (!loading && perfil && !ehSuperadmin) void router.replace('/')
  }, [loading, perfil, ehSuperadmin, router])

  const carregar = async () => {
    const r = await fetch('/api/admins')
    if (!r.ok) return
    const json = (await r.json()) as { admins: AdminRow[] }
    setRows(json.admins)
  }

  useEffect(() => {
    if (ehSuperadmin) void carregar()
  }, [ehSuperadmin])

  const {
    register, handleSubmit, reset,
    formState: { errors, isSubmitting },
  } = useForm<CriarAdminInput>({ resolver: zodResolver(criarAdminSchema) })

  const onCriar = async (data: CriarAdminInput) => {
    const r = await fetch('/api/admins', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    const json = await r.json()
    if (!r.ok) {
      toast({ title: 'Erro ao criar', description: json.error, status: 'error', duration: 6000, isClosable: true })
      return
    }
    setSenhaGerada({ email: json.email, senha: json.senhaTemporaria })
    reset()
    void carregar()
  }

  const alternarAtivo = async (row: AdminRow) => {
    const r = await fetch('/api/admins', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: row.id, ativo: !row.ativo }),
    })
    const json = await r.json()
    if (!r.ok) {
      toast({ title: 'Erro', description: json.error, status: 'error', duration: 5000, isClosable: true })
      return
    }
    void carregar()
  }

  if (!ehSuperadmin) return null

  return (
    <>
      <Head><title>Gestão de Admins — Voz Ativa</title></Head>
      <AdminLayout title="Administradores">
        <Container maxW="4xl" py={8}>
        <VStack spacing={8} align="stretch">
          <Heading as="h1" size="lg">Gestão de administradores</Heading>

          <Box borderWidth="1px" borderRadius="md" p={6}>
            <Heading as="h2" size="md" mb={4}>Criar novo admin</Heading>
            <Box as="form" onSubmit={handleSubmit(onCriar)} noValidate>
              <VStack spacing={4} align="stretch">
                <FormControl isInvalid={!!errors.nome} isRequired>
                  <FormLabel htmlFor="nome">Nome</FormLabel>
                  <Input id="nome" {...register('nome')} placeholder="Nome completo" />
                  <FormErrorMessage>{errors.nome?.message}</FormErrorMessage>
                </FormControl>
                <FormControl isInvalid={!!errors.email} isRequired>
                  <FormLabel htmlFor="email">E-mail</FormLabel>
                  <Input id="email" type="email" {...register('email')} placeholder="servidor@prefeitura.gov.br" />
                  <FormErrorMessage>{errors.email?.message}</FormErrorMessage>
                </FormControl>
                <FormControl isInvalid={!!errors.role} isRequired>
                  <FormLabel htmlFor="role">Papel</FormLabel>
                  <Select id="role" {...register('role')} defaultValue="OPERADOR">
                    <option value="OPERADOR">Operador</option>
                    <option value="GESTOR">Gestor</option>
                  </Select>
                  <FormErrorMessage>{errors.role?.message}</FormErrorMessage>
                </FormControl>
                <Button type="submit" colorScheme="blue" isLoading={isSubmitting} loadingText="Criando...">
                  Criar admin
                </Button>
              </VStack>
            </Box>

            {senhaGerada ? (
              <Box mt={6} p={4} bg="yellow.50" borderWidth="1px" borderColor="yellow.300" borderRadius="md">
                <Text fontWeight="bold" mb={2}>Senha temporária (mostrada apenas uma vez)</Text>
                <Text fontSize="sm">Repasse para <b>{senhaGerada.email}</b>. No primeiro acesso será exigida a troca.</Text>
                <HStack mt={2}>
                  <Code fontSize="md" p={2}>{senhaGerada.senha}</Code>
                  <Button size="sm" onClick={() => void navigator.clipboard.writeText(senhaGerada.senha)}>Copiar</Button>
                  <Button size="sm" variant="ghost" onClick={() => setSenhaGerada(null)}>Fechar</Button>
                </HStack>
              </Box>
            ) : null}
          </Box>

          <Box borderWidth="1px" borderRadius="md" p={6}>
            <Heading as="h2" size="md" mb={4}>Admins do município</Heading>
            <Table size="sm">
              <Thead>
                <Tr><Th>Nome</Th><Th>E-mail</Th><Th>Papel</Th><Th>Status</Th><Th></Th></Tr>
              </Thead>
              <Tbody>
                {rows.map((row) => (
                  <Tr key={row.id}>
                    <Td>{row.nome}</Td>
                    <Td>{row.email}</Td>
                    <Td>{row.role}</Td>
                    <Td>
                      <Badge colorScheme={row.ativo ? 'green' : 'gray'}>
                        {row.ativo ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </Td>
                    <Td>
                      {row.id === perfil?.id ? (
                        <Text fontSize="xs" color="gray.500">você</Text>
                      ) : (
                        <Button size="xs" variant="outline"
                          colorScheme={row.ativo ? 'red' : 'green'}
                          onClick={() => void alternarAtivo(row)}>
                          {row.ativo ? 'Desativar' : 'Reativar'}
                        </Button>
                      )}
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </Box>
        </VStack>
        </Container>
      </AdminLayout>
    </>
  )
}
