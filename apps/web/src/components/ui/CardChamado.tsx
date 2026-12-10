import NextLink from 'next/link'
import NextImage from 'next/image'
import { Box, Flex, HStack, Text } from '@chakra-ui/react'
import { ChevronRight, Flame, TriangleAlert, type LucideIcon } from 'lucide-react'
import { StatusChip } from '@/components/ui/StatusChip'
import type { StatusChamado } from '@/lib/chamados'

type Urgencia = 'NORMAL' | 'ATENCAO' | 'CRITICO'

// Badge de urgência: ícone + rótulo (nunca só cor — acessibilidade). Normal não recebe selo.
const URGENCIA_BADGE: Partial<Record<Urgencia, { label: string; bg: string; color: string; Icon: LucideIcon }>> = {
  ATENCAO: { label: 'Atenção', bg: 'amber.50', color: 'amber.700', Icon: TriangleAlert },
  CRITICO: { label: 'Crítico', bg: 'red.50', color: 'red.700', Icon: Flame },
}

interface CardChamadoProps {
  href: string
  protocolo: string
  titulo: string
  status: StatusChamado
  urgencia: Urgencia
  fotoUrl?: string
  categoriaIcone?: string | null
  /** Data já formatada (ex.: "22/04/2026") */
  data: string
}

/** Card de chamado do design system (PWA Cidadão): selo de urgência (ícone + rótulo, nunca só cor), protocolo mono, status chip e tap para detalhe. */
export function CardChamado({
  href,
  protocolo,
  titulo,
  status,
  urgencia,
  fotoUrl,
  categoriaIcone,
  data,
}: CardChamadoProps) {
  const urg = URGENCIA_BADGE[urgencia]
  const UrgIcon = urg?.Icon
  return (
    <Box
      as={NextLink}
      href={href}
      position="relative"
      display="block"
      overflow="hidden"
      bg="white"
      borderWidth="1px"
      borderColor="gray.200"
      borderRadius="xl"
      boxShadow="sm"
      transition="transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease"
      _hover={{
        textDecoration: 'none',
        transform: 'translateY(-1px)',
        boxShadow: 'lg',
        borderColor: 'gray.300',
      }}
      _active={{ transform: 'translateY(0)', boxShadow: 'sm' }}
    >
      <HStack spacing={0} align="stretch" minH="96px">
        {/* Thumbnail da foto */}
        {fotoUrl ? (
          <Box flexShrink={0} width="96px" position="relative">
            <NextImage
              src={fotoUrl}
              alt={titulo}
              fill
              style={{ objectFit: 'cover' }}
              sizes="96px"
            />
          </Box>
        ) : null}

        {/* Conteúdo */}
        <Flex p={3.5} pl={fotoUrl ? 3.5 : 5} flex={1} minW={0} direction="column" justify="center">
          <HStack justify="space-between" mb={1.5} spacing={2}>
            <HStack spacing={1.5} minW={0}>
              <Text
                fontSize="xs"
                color="gray.500"
                fontWeight={700}
                textTransform="uppercase"
                fontFamily="mono"
                letterSpacing="0.02em"
                noOfLines={1}
              >
                {protocolo}
              </Text>
              {urg && UrgIcon ? (
                <HStack
                  as="span"
                  spacing={1}
                  flexShrink={0}
                  px={1.5}
                  py={0.5}
                  borderRadius="full"
                  bg={urg.bg}
                  color={urg.color}
                >
                  <UrgIcon size={11} strokeWidth={2.4} />
                  <Text
                    as="span"
                    fontSize="xs"
                    fontWeight={700}
                    textTransform="uppercase"
                    letterSpacing="0.02em"
                    lineHeight="1"
                  >
                    {urg.label}
                  </Text>
                </HStack>
              ) : null}
            </HStack>
            <StatusChip status={status} size="sm" />
          </HStack>
          <Text fontSize="md" fontWeight={700} color="gray.900" noOfLines={1}>
            {categoriaIcone ? `${categoriaIcone} ` : ''}
            {titulo}
          </Text>
          <Text fontSize="xs" fontFamily="mono" color="gray.500" mt={1}>
            {data}
          </Text>
        </Flex>

        {/* Affordance de toque */}
        <Flex align="center" pr={2.5} color="gray.300">
          <ChevronRight size={18} />
        </Flex>
      </HStack>
    </Box>
  )
}
