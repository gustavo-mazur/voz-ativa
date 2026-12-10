import type { ReactNode } from 'react'
import { Flex, Text, VStack } from '@chakra-ui/react'
import type { LucideIcon } from 'lucide-react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description?: string
  /** CTA opcional (ex.: botão de resetar filtros) */
  action?: ReactNode
}

/** Estado vazio do design system: ícone em disco cinza + título + descrição + CTA. */
export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <VStack spacing={3} py={10} px={4} textAlign="center">
      <Flex
        w="48px"
        h="48px"
        borderRadius="full"
        bg="gray.100"
        color="gray.400"
        align="center"
        justify="center"
      >
        <Icon size={22} strokeWidth={2} />
      </Flex>
      <Text fontSize="sm" fontWeight={600} color="gray.700">
        {title}
      </Text>
      {description ? (
        <Text fontSize="xs" color="gray.500" maxW="320px" mt={-1.5}>
          {description}
        </Text>
      ) : null}
      {action}
    </VStack>
  )
}
