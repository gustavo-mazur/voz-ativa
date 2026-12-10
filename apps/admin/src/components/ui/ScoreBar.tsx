import { Box, HStack, Text } from '@chakra-ui/react'
import type { UrgenciaChamado } from '@/hooks/useIncidentes'

const COR_URGENCIA: Record<UrgenciaChamado, string> = {
  CRITICO: 'red.500',
  ATENCAO: 'amber.500',
  NORMAL: 'green.600',
}

interface ScoreBarProps {
  score: number
  urgencia: UrgenciaChamado
}

/** Barra de score do design system: trilho cinza + preenchimento na cor da urgência + valor mono. */
export function ScoreBar({ score, urgencia }: ScoreBarProps) {
  const pct = Math.max(0, Math.min(100, Math.round(score)))
  const cor = COR_URGENCIA[urgencia] ?? COR_URGENCIA.NORMAL

  return (
    <HStack spacing={2} flexShrink={0}>
      <Box w="64px" h="6px" bg="gray.100" borderRadius="full" overflow="hidden">
        <Box w={`${pct}%`} h="full" bg={cor} borderRadius="full" transition="width 0.4s ease" />
      </Box>
      <Text fontFamily="mono" fontSize="sm" fontWeight={700} color={cor} minW="28px">
        {pct}
      </Text>
    </HStack>
  )
}
