import { Box, HStack, VStack, Text } from '@chakra-ui/react'
import { Check } from 'lucide-react'
import {
  STATUS_CHAMADO_CONFIG,
  type StatusChamado,
} from '@/lib/chamados'

const TIMELINE_STEPS: StatusChamado[] = [
  'ABERTO',
  'EM_ANALISE',
  'EM_EXECUCAO',
  'RESOLVIDO',
]

interface TimelineStatusProps {
  statusAtual: StatusChamado
}

export function TimelineStatus({ statusAtual }: TimelineStatusProps) {
  const currentIndex = TIMELINE_STEPS.indexOf(statusAtual)

  return (
    <VStack spacing={0} align="flex-start" w="100%">
      {TIMELINE_STEPS.map((step, index) => {
        const isPast = index < currentIndex
        const isCurrent = index === currentIndex
        const isLast = index === TIMELINE_STEPS.length - 1

        return (
          <Box key={step} w="100%">
            <HStack spacing={3} py={2}>
              <Box
                boxSize="24px"
                borderRadius="full"
                bg={isPast ? 'green.500' : isCurrent ? 'brand.500' : 'gray.200'}
                display="flex"
                alignItems="center"
                justifyContent="center"
                flexShrink={0}
              >
                {isPast && <Check size={14} color="white" />}
                {isCurrent && (
                  <Box boxSize="10px" bg="white" borderRadius="full" />
                )}
              </Box>
              <Text
                fontSize="sm"
                fontWeight={isCurrent ? 'bold' : 'normal'}
                color={
                  isCurrent ? 'brand.600' : isPast ? 'gray.700' : 'gray.500'
                }
              >
                {STATUS_CHAMADO_CONFIG[step].label}
              </Text>
            </HStack>
            {!isLast && (
              <Box
                ml="11px"
                h="20px"
                w="2px"
                bg={isPast ? 'green.300' : 'gray.200'}
              />
            )}
          </Box>
        )
      })}
    </VStack>
  )
}
