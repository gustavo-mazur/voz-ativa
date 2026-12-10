import { Box, HStack, Text } from '@chakra-ui/react'

interface StatusConfig {
  label: string
  dot: string
  bg: string
  color: string
}

const STATUS_CONFIG: Record<string, StatusConfig> = {
  ABERTO:      { label: 'Aberto',      dot: 'brand.500',  bg: 'brand.50',  color: 'brand.700' },
  EM_ANALISE:  { label: 'Em análise',  dot: 'purple.500', bg: 'purple.50', color: 'purple.700' },
  EM_EXECUCAO: { label: 'Em execução', dot: 'amber.500',  bg: 'amber.50',  color: 'amber.700' },
  RESOLVIDO:   { label: 'Resolvido',   dot: 'green.500',  bg: 'green.50',  color: 'green.700' },
}

const FALLBACK: StatusConfig = { label: '', dot: 'gray.400', bg: 'gray.100', color: 'gray.600' }

export function statusLabel(status: string): string {
  return STATUS_CONFIG[status]?.label ?? status
}

interface StatusChipProps {
  status: string
  size?: 'sm' | 'md'
}

/** Chip de status do design system: ponto colorido + rótulo em pílula suave. */
export function StatusChip({ status, size = 'md' }: StatusChipProps) {
  const cfg = STATUS_CONFIG[status] ?? { ...FALLBACK, label: status }
  return (
    <HStack
      as="span"
      display="inline-flex"
      spacing={1.5}
      px={size === 'sm' ? 2 : 2.5}
      py={size === 'sm' ? 0.5 : 1}
      bg={cfg.bg}
      color={cfg.color}
      borderRadius="full"
      flexShrink={0}
    >
      <Box w="6px" h="6px" borderRadius="full" bg={cfg.dot} />
      <Text as="span" fontSize={size === 'sm' ? '2xs' : 'xs'} fontWeight={600} whiteSpace="nowrap">
        {cfg.label}
      </Text>
    </HStack>
  )
}
