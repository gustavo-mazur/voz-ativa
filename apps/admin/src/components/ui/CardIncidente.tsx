import NextLink from 'next/link'
import { Badge, Box, Flex, HStack, Stack, Text } from '@chakra-ui/react'
import { ChevronRight, MapPin, Users } from 'lucide-react'
import { BadgeUrgencia, URGENCIA_CONFIG } from '@/components/BadgeUrgencia'
import { StatusChip } from '@/components/ui/StatusChip'
import { ScoreBar } from '@/components/ui/ScoreBar'
import type { StatusChamado, UrgenciaChamado } from '@/hooks/useIncidentes'

interface CardIncidenteProps {
  href: string
  urgencia: UrgenciaChamado
  score: number
  status: StatusChamado
  categoria: string
  endereco?: string | null
  reportes: number
  secretaria?: string | null
  /** Tempo decorrido já formatado (ex.: "há 3 dias") */
  tempo: string
}

/** Card de incidente da lista principal — faixa de urgência, badges, score bar e estados de hover. */
export function CardIncidente({
  href,
  urgencia,
  score,
  status,
  categoria,
  endereco,
  reportes,
  secretaria,
  tempo,
}: CardIncidenteProps) {
  const strip = `${URGENCIA_CONFIG[urgencia]?.scheme ?? 'green'}.500`

  return (
    <Box
      as={NextLink}
      href={href}
      position="relative"
      overflow="hidden"
      bg="white"
      borderWidth="1px"
      borderColor="gray.200"
      borderRadius="xl"
      shadow="card"
      pl={5}
      pr={4}
      py={4}
      transition="transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease"
      _hover={{
        textDecoration: 'none',
        transform: 'translateY(-1px)',
        shadow: 'cardHover',
        borderColor: 'gray.300',
      }}
      _active={{ transform: 'translateY(0)', shadow: 'card' }}
    >
      {/* Faixa de urgência */}
      <Box position="absolute" left={0} top={0} bottom={0} w="4px" bg={strip} />

      <Stack
        direction={{ base: 'column', md: 'row' }}
        justify="space-between"
        align={{ base: 'stretch', md: 'center' }}
        spacing={3}
      >
        <Box flex={1} minW={0}>
          {/* Linha 1: urgência + categoria + endereço */}
          <Flex align="center" gap={2.5} wrap="wrap">
            <BadgeUrgencia urgencia={urgencia} score={score} />
            <Text fontSize="md" fontWeight={700} color="gray.900" noOfLines={1}>
              {categoria}
            </Text>
            <HStack spacing={1} color="gray.500" minW={0}>
              <MapPin size={13} strokeWidth={2} />
              <Text fontSize="sm" noOfLines={1}>
                {endereco || 'Endereço não disponível'}
              </Text>
            </HStack>
          </Flex>

          {/* Linha 2: reportes + secretaria + tempo */}
          <HStack spacing={3} mt={2} color="gray.500" flexWrap="wrap">
            <HStack spacing={1}>
              <Users size={13} strokeWidth={2} />
              <Text fontSize="xs">
                <Text as="span" fontWeight={700} color="gray.700">
                  {reportes}
                </Text>{' '}
                {reportes === 1 ? 'reporte' : 'reportes'}
              </Text>
            </HStack>
            {secretaria ? (
              <Text fontSize="xs" fontWeight={500} color="gray.600" noOfLines={1}>
                {secretaria}
              </Text>
            ) : (
              <Badge bg="amber.50" color="amber.700" fontSize="2xs">
                Sem atribuição
              </Badge>
            )}
            <Text fontSize="2xs" fontFamily="mono" color="gray.400">
              {tempo}
            </Text>
          </HStack>
        </Box>

        {/* Direita: status + score */}
        <Flex
          direction={{ base: 'row', md: 'column' }}
          align={{ base: 'center', md: 'flex-end' }}
          justify={{ base: 'space-between', md: 'center' }}
          gap={2}
          flexShrink={0}
        >
          <StatusChip status={status} />
          <HStack spacing={1.5}>
            <ScoreBar score={score} urgencia={urgencia} />
            <Box color="gray.300">
              <ChevronRight size={16} />
            </Box>
          </HStack>
        </Flex>
      </Stack>
    </Box>
  )
}
