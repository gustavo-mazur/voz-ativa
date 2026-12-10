import { Box, HStack, Text } from '@chakra-ui/react'
import { STATUS_CHAMADO_CONFIG, type StatusChamado } from '@/lib/chamados'

interface ChipVisual {
  dot: string
  bg: string
  color: string
}

// Variants do design system (Badge — Status & Urgência no Figma)
const CHIP_VISUAL: Record<StatusChamado, ChipVisual> = {
  ABERTO:      { dot: 'blue.500',   bg: 'blue.50',   color: 'blue.700' },
  EM_ANALISE:  { dot: 'purple.500', bg: 'purple.50', color: 'purple.700' },
  EM_EXECUCAO: { dot: 'amber.500',  bg: 'amber.50',  color: 'amber.700' },
  RESOLVIDO:   { dot: 'green.500',  bg: 'green.50',  color: 'green.700' },
}

interface StatusChipProps {
  status: StatusChamado
  size?: 'sm' | 'md'
  /** Eleva o chip com sombra (uso sobre fotos/mapas) */
  elevated?: boolean
}

/** Chip de status do design system: ponto colorido + rótulo em pílula suave. */
export function StatusChip({ status, size = 'md', elevated = false }: StatusChipProps) {
  const visual = CHIP_VISUAL[status]
  const label = STATUS_CHAMADO_CONFIG[status].label

  return (
    <HStack
      as="span"
      display="inline-flex"
      spacing={1.5}
      px={size === 'sm' ? 2 : 2.5}
      py={size === 'sm' ? 0.5 : 1}
      bg={visual.bg}
      color={visual.color}
      borderRadius="full"
      flexShrink={0}
      boxShadow={elevated ? 'md' : undefined}
    >
      <Box w="6px" h="6px" borderRadius="full" bg={visual.dot} />
      <Text as="span" fontSize={size === 'sm' ? 'xs' : 'sm'} fontWeight={600} whiteSpace="nowrap">
        {label}
      </Text>
    </HStack>
  )
}
