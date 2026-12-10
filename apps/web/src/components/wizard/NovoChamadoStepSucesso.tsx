import NextLink from 'next/link'
import { Box, Button, Flex, HStack, Text, VStack } from '@chakra-ui/react'
import { motion } from 'framer-motion'
import { CheckCircle2, Clock, Copy, ShieldCheck } from 'lucide-react'
import { useMunicipioConfig } from '@/hooks/useMunicipioConfig'

export interface NovoChamadoStepSucessoProps {
  protocoloGerado?: string | null
  onCopyProtocolo?: () => void
  /** Modo pendente: chamado salvo offline, sem protocolo ainda */
  pendente?: boolean
}

const MotionBox = motion(Box)
const MotionFlex = motion(Flex)

export function NovoChamadoStepSucesso({ protocoloGerado, onCopyProtocolo, pendente = false }: NovoChamadoStepSucessoProps) {
  const municipio = useMunicipioConfig()
  const nomeMunicipio = municipio?.nome ?? 'Prefeitura'

  return (
    <VStack spacing={6} align="stretch" textAlign="center">
      {/* Confirmação — selo cívico com anel pulsante */}
      <VStack spacing={3}>
        <Box position="relative" w="72px" h="72px" mx="auto">
          <MotionBox
            position="absolute"
            inset={0}
            borderRadius="full"
            borderWidth="2px"
            borderColor={pendente ? 'orange.400' : 'green.500'}
            initial={{ scale: 0.7, opacity: 0.6 }}
            animate={{ scale: 1.6, opacity: 0 }}
            transition={{ delay: 0.15, duration: 0.9, ease: 'easeOut' }}
            aria-hidden
          />
          <MotionFlex
            position="absolute"
            inset={0}
            w="72px"
            h="72px"
            borderRadius="full"
            bg={pendente ? 'orange.50' : 'green.50'}
            color={pendente ? 'orange.500' : 'green.500'}
            align="center"
            justify="center"
            boxShadow={pendente ? '0 8px 24px rgba(221, 107, 32, 0.18)' : '0 8px 24px rgba(5, 122, 85, 0.18)'}
            initial={{ scale: 0, opacity: 0, rotate: -10 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 18, mass: 0.7 }}
          >
            {pendente ? <Clock size={40} strokeWidth={2.2} /> : <CheckCircle2 size={40} strokeWidth={2.2} />}
          </MotionFlex>
        </Box>
        <Text color="gray.600" fontWeight="medium" maxW="300px" mx="auto">
          {pendente
            ? 'Chamado salvo no aparelho — será enviado quando houver conexão.'
            : 'Sua solicitação foi enviada à prefeitura. Guarde o protocolo abaixo para acompanhar.'}
        </Text>
      </VStack>

      {/* Comprovante de protocolo — só no modo online (com protocolo) */}
      {!pendente && protocoloGerado && (
        <Box
          bg="white"
          borderWidth="1px"
          borderColor="gray.200"
          borderRadius="2xl"
          overflow="hidden"
          boxShadow="md"
        >
          {/* Faixa institucional — o ÚNICO kicker do app (não é reflex). */}
          <HStack
            spacing={2}
            justify="center"
            px={5}
            py={3}
            bg="brand.700"
            color="white"
          >
            <ShieldCheck size={14} strokeWidth={2.4} />
            <Text
              fontSize="xs"
              fontWeight={700}
              letterSpacing="0.14em"
              textTransform="uppercase"
            >
              Protocolo oficial
            </Text>
          </HStack>

          <VStack spacing={2} px={5} py={8} bg="brand.50">
            <MotionBox
              initial={{ opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.25, duration: 0.35, ease: 'easeOut' }}
            >
              <Text
                fontFamily="mono"
                fontSize="2xl"
                fontWeight="bold"
                color="gray.900"
                letterSpacing="0.04em"
                lineHeight="1"
                textAlign="center"
              >
                {protocoloGerado}
              </Text>
            </MotionBox>
            <Text fontSize="xs" color="brand.700" fontWeight="medium" mt={1}>
              {nomeMunicipio} • Voz Ativa
            </Text>
            <Button
              size="sm"
              variant="outline"
              colorScheme="brand"
              onClick={onCopyProtocolo}
              leftIcon={<Copy size={16} strokeWidth={2.2} />}
              minH="36px"
              borderRadius="control"
              mt={3}
            >
              Copiar protocolo
            </Button>
          </VStack>
        </Box>
      )}

      {/* Ações */}
      <VStack spacing={3} mt={1} align="stretch">
        <Button as={NextLink} href="/meus-chamados" colorScheme="brand" size="lg" h="52px" borderRadius="control" fontWeight="bold">
          Acompanhar meu chamado
        </Button>
        <Button as={NextLink} href="/" variant="outline" size="lg" h="52px" borderRadius="control" colorScheme="brand">
          Voltar ao mapa
        </Button>
      </VStack>
    </VStack>
  )
}
