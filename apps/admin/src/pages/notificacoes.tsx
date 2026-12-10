import { useRef } from 'react'
import Head from 'next/head'
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  Badge,
  Box,
  Button,
  Container,
  Skeleton,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  useDisclosure,
  useToast,
  VStack,
} from '@chakra-ui/react'
import { MailCheck, RefreshCw, Trash2 } from 'lucide-react'
import { AdminLayout } from '@/components/AdminLayout'
import { EmptyState } from '@/components/ui/EmptyState'
import { Panel } from '@/components/ui/Panel'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAdminAuthStore } from '@/stores/adminAuthStore'

type NotificacaoPendente = {
  id: string
  telefone: string
  mensagem: string
  tentativas: number
  proximo_em: string | null
  erro: string | null
}

function mascararTelefone(telefone: string) {
  if (!telefone) return ''
  // Assumes format like +5545999990001
  if (telefone.length < 8) return telefone
  const inicio = telefone.slice(0, 5) // +5545
  const fim = telefone.slice(-4) // 0001
  return `${inicio}***${fim}`
}

export default function NotificacoesPendentes() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const perfil = useAdminAuthStore((s) => s.perfil)
  const { isOpen, onOpen, onClose } = useDisclosure()
  const cancelRef = useRef<HTMLButtonElement>(null)

  // Fetch pending notifications
  const { data: notificacoes, isLoading } = useQuery({
    queryKey: ['notificacoes-pendentes', perfil?.municipio_id],
    queryFn: async () => {
      if (!perfil?.municipio_id) return []

      const { data, error } = await supabase
        .from('notificacoes_pendentes')
        .select('*')
        .eq('enviado', false)
        .order('criado_em', { ascending: false })

      if (error) throw error
      return (data ?? []) as NotificacaoPendente[]
    },
    enabled: !!perfil?.municipio_id,
    refetchInterval: 60 * 1000, // Atualiza a cada 60s
  })

  // Mutation to retry Edge Function
  const retryMutation = useMutation({
    mutationFn: async () => {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession()
      if (sessionError) throw sessionError
      if (!session?.access_token) throw new Error('Sessão expirada')

      // Calls edge function 'whatsapp' in retry mode
      const { data, error } = await supabase.functions.invoke('whatsapp', {
        body: { retry: true },
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      })
      if (error) throw error
      return data
    },
    onSuccess: () => {
      toast({
        title: 'Reenvio iniciado',
        description: 'As notificações pendentes estão sendo processadas.',
        status: 'info',
        duration: 5000,
        isClosable: true,
      })
      void queryClient.invalidateQueries({ queryKey: ['notificacoes-pendentes'] })
    },
    onError: (error: unknown) => {
      toast({
        title: 'Erro ao reenviar',
        description: error instanceof Error ? error.message : 'Erro desconhecido',
        status: 'error',
        duration: 5000,
        isClosable: true,
      })
    },
  })

  const limparHistoricoMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('notificacoes_pendentes')
        .delete()
        .not('id', 'is', null)

      if (error) throw error
    },
    onSuccess: () => {
      toast({
        title: 'Histórico apagado',
        description: 'Todo o histórico de mensagens foi removido.',
        status: 'success',
        duration: 5000,
        isClosable: true,
      })
      void queryClient.invalidateQueries({ queryKey: ['notificacoes-pendentes'] })
      onClose()
    },
    onError: (error: unknown) => {
      toast({
        title: 'Erro ao apagar histórico',
        description: error instanceof Error ? error.message : 'Erro desconhecido',
        status: 'error',
        duration: 5000,
        isClosable: true,
      })
    },
  })

  const pendentesAtivas = notificacoes?.filter((n) => n.tentativas < 5) || []

  return (
    <>
      <Head>
        <title>Notificações Pendentes — Voz Ativa</title>
      </Head>

      <AdminLayout
        title="Notificações Pendentes"
        actions={
          <>
            {pendentesAtivas.length > 0 && (
              <Badge bg="red.50" color="red.700" fontSize="sm" borderRadius="full" px={2.5} fontFamily="mono">
                {pendentesAtivas.length}
              </Badge>
            )}
            <Button
              colorScheme="blue"
              size="sm"
              leftIcon={<RefreshCw size={15} />}
              onClick={() => retryMutation.mutate()}
              isLoading={retryMutation.isPending}
              isDisabled={!notificacoes || notificacoes.length === 0}
            >
              Reenviar agora
            </Button>
            <Button
              colorScheme="red"
              variant="outline"
              size="sm"
              leftIcon={<Trash2 size={15} />}
              onClick={onOpen}
            >
              Limpar histórico
            </Button>
          </>
        }
      >
        <AlertDialog isOpen={isOpen} leastDestructiveRef={cancelRef} onClose={onClose} isCentered>
          <AlertDialogOverlay bg="blackAlpha.500" backdropFilter="blur(4px)">
            <AlertDialogContent mx={4} borderRadius="xl">
              <AlertDialogHeader fontSize="lg" letterSpacing="-0.015em">
                Apagar histórico de mensagens
              </AlertDialogHeader>
              <AlertDialogBody>
                Isso remove permanentemente todo o histórico de mensagens de WhatsApp
                (enviadas, pendentes e com erro) deste município. Essa ação não pode ser
                desfeita. Deseja continuar?
              </AlertDialogBody>
              <AlertDialogFooter gap={3}>
                <Button ref={cancelRef} variant="outline" borderColor="gray.300" onClick={onClose}>
                  Cancelar
                </Button>
                <Button
                  colorScheme="red"
                  onClick={() => limparHistoricoMutation.mutate()}
                  isLoading={limparHistoricoMutation.isPending}
                >
                  Apagar histórico
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialogOverlay>
        </AlertDialog>

        <Container maxW="container.xl" py={{ base: 6, md: 8 }}>
          <VStack spacing={5} align="stretch">
            <Panel title="Fila de envio — WhatsApp">
              {isLoading ? (
                <VStack spacing={3} align="stretch">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} height="32px" borderRadius="md" />
                  ))}
                </VStack>
              ) : !notificacoes || notificacoes.length === 0 ? (
                <EmptyState
                  icon={MailCheck}
                  title="Nenhuma notificação pendente"
                  description="Todas as mensagens foram entregues aos cidadãos. A fila é atualizada automaticamente a cada minuto."
                />
              ) : (
                <Box overflowX="auto" mx={-5} px={5}>
                  <Table variant="simple" size="sm">
                    <Thead>
                      <Tr>
                        {['Telefone', 'Mensagem', 'Tentativas', 'Próximo retry', 'Erro recente'].map(
                          (h, i) => (
                            <Th
                              key={h}
                              isNumeric={i === 2}
                              fontSize="2xs"
                              letterSpacing="0.08em"
                              color="gray.500"
                              bg="gray.50"
                              whiteSpace="nowrap"
                            >
                              {h}
                            </Th>
                          ),
                        )}
                      </Tr>
                    </Thead>
                    <Tbody>
                      {notificacoes.map((notif) => {
                        const esgotada = notif.tentativas >= 5
                        return (
                          <Tr key={notif.id} bg={esgotada ? 'red.50' : 'transparent'}>
                            <Td fontFamily="mono" fontSize="xs" color="gray.700" whiteSpace="nowrap">
                              {mascararTelefone(notif.telefone)}
                            </Td>
                            <Td maxW="300px" isTruncated fontSize="sm" color="gray.600" title={notif.mensagem}>
                              {notif.mensagem}
                            </Td>
                            <Td isNumeric>
                              <Badge
                                bg={esgotada ? 'red.100' : 'amber.50'}
                                color={esgotada ? 'red.700' : 'amber.700'}
                                fontFamily="mono"
                              >
                                {notif.tentativas}
                              </Badge>
                            </Td>
                            <Td fontSize="xs" fontFamily="mono" color="gray.600" whiteSpace="nowrap">
                              {notif.proximo_em
                                ? new Date(notif.proximo_em).toLocaleString('pt-BR')
                                : 'Aguardando'}
                            </Td>
                            <Td maxW="200px" isTruncated fontSize="xs" color="red.600" title={notif.erro ?? undefined}>
                              {notif.erro || <Text as="span" color="gray.400">—</Text>}
                            </Td>
                          </Tr>
                        )
                      })}
                    </Tbody>
                  </Table>
                </Box>
              )}
            </Panel>
          </VStack>
        </Container>
      </AdminLayout>
    </>
  )
}
