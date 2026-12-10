import { HStack, Text, Tooltip } from '@chakra-ui/react'
import { CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { UrgenciaChamado } from '../hooks/useIncidentes'

interface UrgenciaConfig {
  label: string
  scheme: string
  icon: LucideIcon
}

export const URGENCIA_CONFIG: Record<UrgenciaChamado, UrgenciaConfig> = {
  CRITICO: { label: 'CRÍTICO', scheme: 'red', icon: CircleAlert },
  ATENCAO: { label: 'ATENÇÃO', scheme: 'amber', icon: TriangleAlert },
  NORMAL: { label: 'NORMAL', scheme: 'green', icon: CircleCheck },
}

interface BadgeUrgenciaProps {
  urgencia: UrgenciaChamado
  /** Quando informado, exibe tooltip com o score consolidado */
  score?: number
}

/** Badge de urgência do design system: ícone + rótulo em pílula suave. */
export function BadgeUrgencia({ score, urgencia }: BadgeUrgenciaProps) {
  const cfg = URGENCIA_CONFIG[urgencia] ?? URGENCIA_CONFIG.NORMAL
  const Icon = cfg.icon

  const badge = (
    <HStack
      as="span"
      display="inline-flex"
      spacing={1}
      px={2}
      py={0.5}
      bg={`${cfg.scheme}.50`}
      color={`${cfg.scheme}.700`}
      borderRadius="full"
      cursor={score != null ? 'help' : undefined}
      flexShrink={0}
    >
      <Icon size={12} strokeWidth={2.5} />
      <Text as="span" fontSize="2xs" fontWeight={700} letterSpacing="0.04em" whiteSpace="nowrap">
        {cfg.label}
      </Text>
    </HStack>
  )

  if (score == null) return badge

  return (
    <Tooltip
      label={`Score ${Math.round(score)} — atualizado hoje às 02:00`}
      hasArrow
      placement="top"
    >
      {badge}
    </Tooltip>
  )
}
