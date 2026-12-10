import { useState } from 'react'
import {
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  HStack,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Select,
  Text,
  Textarea,
  useToast,
} from '@chakra-ui/react'
import { ChevronRight, MessageCircle } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { type StatusChamado } from '@/hooks/useIncidentes'
import { StatusChip, statusLabel } from '@/components/ui/StatusChip'
import {
  criarPayloadMudarStatusIncidente,
  descricaoChamadosAtualizados,
  proximoStatusPermitido,
  queryKeysAposMudarStatusIncidente,
} from '@/utils/admin'

interface ModalMudarStatusProps {
  isOpen: boolean
  onClose: () => void
  incidenteId: string
  statusAtual: StatusChamado
  secretariaAtual: string | null
}

const OPCOES_SECRETARIA = [
  'Sec. de Obras',
  'Sec. de Meio Ambiente',
  'Sec. de Trânsito',
  'Sec. de Saúde',
]

const NOTA_MAX = 280

export function ModalMudarStatus({
  isOpen,
  onClose,
  incidenteId,
  statusAtual,
  secretariaAtual,
}: ModalMudarStatusProps) {
  const [novoStatus, setNovoStatus] = useState<StatusChamado | ''>('')
  const [secretaria, setSecretaria] = useState(secretariaAtual || '')
  const [nota, setNota] = useState('')
  const toast = useToast()
  const queryClient = useQueryClient()

  const statusPermitidos = proximoStatusPermitido(statusAtual)

  const updateStatusMutation = useMutation({
    mutationFn: async () => {
      if (!novoStatus) throw new Error('Selecione o novo status')

      const { data, error } = await supabase.rpc(
        'mudar_status_incidente',
        criarPayloadMudarStatusIncidente({
          incidenteId,
          novoStatus,
          secretaria,
          nota,
        }),
      )

      if (error) throw error

      const resultado = Array.isArray(data) ? data[0] : data
      return Number((resultado as { chamados_afetados?: number } | null)?.chamados_afetados ?? 0)
    },
    onSuccess: (afetadosCount) => {
      toast({
        title: 'Status atualizado',
        description: descricaoChamadosAtualizados(afetadosCount),
        status: 'success',
        duration: 5000,
        isClosable: true,
      })
      queryKeysAposMudarStatusIncidente(incidenteId).forEach((queryKey) => {
        void queryClient.invalidateQueries({ queryKey })
      })
      onClose()
      setNovoStatus('')
      setNota('')
    },
    onError: (error: unknown) => {
      toast({
        title: 'Erro ao atualizar status',
        description: error instanceof Error ? error.message : 'Erro desconhecido',
        status: 'error',
        duration: 5000,
        isClosable: true,
      })
    },
  })

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered>
      <ModalOverlay bg="blackAlpha.500" backdropFilter="blur(4px)" />
      <ModalContent maxW="480px" borderRadius="xl" mx={4}>
        <ModalHeader pb={1} fontSize="lg" letterSpacing="-0.015em">
          Atualizar Status do Incidente
        </ModalHeader>
        <ModalCloseButton top={4} />
        <ModalBody pb={2}>
          {/* Transição de status */}
          <Flex
            bg="gray.50"
            borderWidth="1px"
            borderColor="gray.100"
            borderRadius="lg"
            p={4}
            mb={5}
            align="center"
            justify="space-between"
          >
            <Box>
              <Text
                fontSize="2xs"
                fontWeight={700}
                textTransform="uppercase"
                letterSpacing="0.08em"
                color="gray.400"
                mb={1.5}
              >
                Status atual
              </Text>
              <StatusChip status={statusAtual} />
            </Box>
            <Box color="gray.300">
              <ChevronRight size={18} />
            </Box>
            <Box textAlign="right">
              <Text
                fontSize="2xs"
                fontWeight={700}
                textTransform="uppercase"
                letterSpacing="0.08em"
                color="gray.400"
                mb={1.5}
              >
                Novo status
              </Text>
              {novoStatus ? (
                <StatusChip status={novoStatus} />
              ) : (
                <Text
                  as="span"
                  fontSize="xs"
                  color="gray.400"
                  px={2.5}
                  py={1}
                  borderWidth="1px"
                  borderStyle="dashed"
                  borderColor="gray.300"
                  borderRadius="full"
                >
                  selecione abaixo
                </Text>
              )}
            </Box>
          </Flex>

          <FormControl isRequired>
            <FormLabel fontSize="sm" fontWeight={600}>
              Novo Status
            </FormLabel>
            <Select
              placeholder="Selecione o novo status"
              value={novoStatus}
              borderRadius="lg"
              onChange={(e) => setNovoStatus(e.target.value as StatusChamado)}
            >
              {statusPermitidos.map((s) => (
                <option key={s} value={s}>
                  {statusLabel(s)}
                </option>
              ))}
            </Select>
          </FormControl>

          {novoStatus === 'EM_EXECUCAO' && (
            <FormControl mt={4} isRequired>
              <FormLabel fontSize="sm" fontWeight={600}>
                Secretaria Responsável
              </FormLabel>
              <Select
                placeholder="Selecione a secretaria"
                value={secretaria}
                borderRadius="lg"
                onChange={(e) => setSecretaria(e.target.value)}
              >
                {OPCOES_SECRETARIA.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </Select>
            </FormControl>
          )}

          <FormControl mt={4}>
            <Flex justify="space-between" align="baseline">
              <FormLabel fontSize="sm" fontWeight={600} mb={1}>
                Nota interna{' '}
                <Text as="span" fontWeight={400} color="gray.400">
                  (opcional)
                </Text>
              </FormLabel>
              <Text fontSize="2xs" fontFamily="mono" color="gray.400">
                {nota.length}/{NOTA_MAX}
              </Text>
            </Flex>
            <Textarea
              placeholder="Visível apenas para a equipe interna..."
              value={nota}
              maxLength={NOTA_MAX}
              borderRadius="lg"
              onChange={(e) => setNota(e.target.value)}
            />
          </FormControl>

          {/* Aviso WhatsApp */}
          {novoStatus && (
            <HStack
              mt={4}
              bg="green.50"
              borderWidth="1px"
              borderColor="green.100"
              borderRadius="lg"
              px={4}
              py={3}
              spacing={3}
              align="flex-start"
            >
              <Box color="green.600" pt={0.5}>
                <MessageCircle size={18} strokeWidth={2.2} />
              </Box>
              <Box>
                <Text fontSize="sm" fontWeight={600} color="gray.800">
                  Os cidadãos serão notificados via WhatsApp
                </Text>
                <Text fontSize="xs" color="gray.600">
                  sobre a mudança para{' '}
                  <Text as="span" fontWeight={700} color="green.700">
                    {statusLabel(novoStatus)}
                  </Text>
                </Text>
              </Box>
            </HStack>
          )}
        </ModalBody>

        <ModalFooter gap={3}>
          <Button variant="outline" borderColor="gray.300" flex={1} onClick={onClose}>
            Cancelar
          </Button>
          <Button
            colorScheme="blue"
            flex={1.4}
            onClick={() => updateStatusMutation.mutate()}
            isLoading={updateStatusMutation.isPending}
            isDisabled={!novoStatus}
          >
            Confirmar atualização
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
