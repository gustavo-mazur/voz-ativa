import type { ReactNode } from 'react'
import { Box, HStack, Text } from '@chakra-ui/react'
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

type Variante = 'info' | 'success' | 'warning' | 'error'

interface VarianteConfig {
  bg: string
  border: string
  iconColor: string
  icon: LucideIcon
}

// Cards de feedback do design system (Figma: Demanda enviada / Erro ao enviar / Foto obrigatória / Status atualizado)
const VARIANTES: Record<Variante, VarianteConfig> = {
  info:    { bg: 'brand.50', border: 'brand.100', iconColor: 'brand.600', icon: Info },
  success: { bg: 'green.50', border: 'green.100', iconColor: 'green.600', icon: CircleCheck },
  warning: { bg: 'amber.50', border: 'amber.100', iconColor: 'amber.600', icon: TriangleAlert },
  error:   { bg: 'red.50',   border: 'red.100',   iconColor: 'red.600',   icon: CircleAlert },
}

interface InfoBannerProps {
  variante: Variante
  titulo: string
  descricao?: string
  /** Substitui o ícone padrão da variante */
  icon?: LucideIcon
  /** Ação de recuperação opcional (ex.: botão "Tentar novamente") */
  action?: ReactNode
}

/** Banner de feedback do design system: fundo suave + borda + ícone + título/descrição. */
export function InfoBanner({ variante, titulo, descricao, icon, action }: InfoBannerProps) {
  const cfg = VARIANTES[variante]
  const Icon = icon ?? cfg.icon

  return (
    <HStack
      bg={cfg.bg}
      borderWidth="1px"
      borderColor={cfg.border}
      borderRadius="lg"
      px={4}
      py={3}
      spacing={3}
      align="flex-start"
    >
      <Box color={cfg.iconColor} pt={0.5} flexShrink={0}>
        <Icon size={18} strokeWidth={2.2} />
      </Box>
      <Box>
        <Text fontSize="sm" fontWeight={600} color="gray.800">
          {titulo}
        </Text>
        {descricao ? (
          <Text fontSize="xs" color="gray.600" mt={0.5}>
            {descricao}
          </Text>
        ) : null}
        {action ? <Box mt={2}>{action}</Box> : null}
      </Box>
    </HStack>
  )
}
