import { Badge, Box, HStack, Skeleton, SkeletonText, Text, VStack } from '@chakra-ui/react'
import { Panel } from '@/components/ui/Panel'
import type { PorArea } from '@/hooks/useDashboard'

function urgenciaScheme(urgencia: string): string {
  switch (urgencia) {
    case 'CRITICO':
      return 'red'
    case 'ATENCAO':
      return 'amber'
    default:
      return 'green'
  }
}

function urgenciaLabel(urgencia: string): string {
  switch (urgencia) {
    case 'CRITICO':
      return 'Crítico'
    case 'ATENCAO':
      return 'Atenção'
    default:
      return 'Normal'
  }
}

interface Props {
  data: PorArea[] | undefined
  isLoading: boolean
}

export function ListaAreasCriticas({ data, isLoading }: Props) {
  if (isLoading || !data) {
    return (
      <Box bg="white" p={6} borderWidth="1px" borderColor="gray.200" borderRadius="xl" shadow="card">
        <Skeleton height="20px" mb={4} width="160px" />
        <VStack spacing={3} align="stretch">
          {[1, 2, 3, 4, 5].map((i) => (
            <SkeletonText key={i} noOfLines={2} spacing="2" />
          ))}
        </VStack>
      </Box>
    )
  }

  return (
    <Panel title="Áreas Críticas — Top 5">
      {data.length === 0 ? (
        <Text color="gray.400" textAlign="center" py={8}>
          Nenhuma área com chamados abertos
        </Text>
      ) : (
        <VStack spacing={2} align="stretch">
          {data.map((area, i) => {
            const scheme = urgenciaScheme(area.urgencia)
            return (
              <HStack
                key={i}
                spacing={3}
                p={3}
                borderWidth="1px"
                borderColor="gray.100"
                borderRadius="lg"
                transition="background 0.15s, border-color 0.15s"
                _hover={{ bg: 'gray.50', borderColor: 'gray.200' }}
              >
                <Text
                  fontFamily="mono"
                  fontSize="sm"
                  fontWeight={700}
                  color="gray.300"
                  w="26px"
                  flexShrink={0}
                >
                  {String(i + 1).padStart(2, '0')}
                </Text>
                <Box w="3px" alignSelf="stretch" borderRadius="full" bg={`${scheme}.400`} flexShrink={0} />
                <Box flex={1} minW={0}>
                  <Text fontSize="sm" fontWeight={600} color="gray.800" noOfLines={1}>
                    {area.endereco}
                  </Text>
                  <Text fontSize="xs" color="gray.500" fontFamily="mono">
                    {area.total} chamado{area.total !== 1 ? 's' : ''}
                  </Text>
                </Box>
                <Badge colorScheme={scheme} variant="subtle" flexShrink={0}>
                  {urgenciaLabel(area.urgencia)}
                </Badge>
              </HStack>
            )
          })}
        </VStack>
      )}
    </Panel>
  )
}
