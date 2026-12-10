import { Box, Flex, Text } from '@chakra-ui/react'
import type { LucideIcon } from 'lucide-react'

interface KpiCardProps {
  label: string
  value: string | number
  hint?: string
  icon: LucideIcon
  scheme: 'red' | 'blue' | 'green' | 'amber'
}

/** KPI Card do design system: label em caps, número 3xl mono, chip de ícone e barra de acento. */
export function KpiCard({ label, value, hint, icon: Icon, scheme }: KpiCardProps) {
  return (
    <Box
      position="relative"
      overflow="hidden"
      bg="white"
      borderWidth="1px"
      borderColor="gray.200"
      borderRadius="xl"
      shadow="card"
      p={5}
      transition="transform 0.18s ease, box-shadow 0.18s ease"
      _hover={{ transform: 'translateY(-2px)', shadow: 'cardHover' }}
    >
      <Flex justify="space-between" align="flex-start" gap={3}>
        <Text
          fontSize="xs"
          fontWeight={700}
          textTransform="uppercase"
          letterSpacing="0.08em"
          color="gray.500"
          pt={1}
        >
          {label}
        </Text>
        <Flex
          w="38px"
          h="38px"
          flexShrink={0}
          borderRadius="lg"
          bg={`${scheme}.50`}
          color={`${scheme}.600`}
          align="center"
          justify="center"
        >
          <Icon size={19} strokeWidth={2.2} />
        </Flex>
      </Flex>
      <Text fontFamily="mono" fontSize="4xl" fontWeight={700} color="gray.900" lineHeight={1.15} mt={2}>
        {value}
      </Text>
      {hint ? (
        <Text fontSize="xs" color="gray.400" mt={1}>
          {hint}
        </Text>
      ) : null}
      <Box
        position="absolute"
        bottom={0}
        left={0}
        right={0}
        h="3px"
        bgGradient={`linear(to-r, ${scheme}.500, ${scheme}.300)`}
      />
    </Box>
  )
}
