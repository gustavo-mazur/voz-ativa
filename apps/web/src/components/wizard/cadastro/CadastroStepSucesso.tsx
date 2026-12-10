import NextLink from 'next/link'
import { Box, Button, Flex, Heading, Text, VStack, HStack } from '@chakra-ui/react'
import { motion } from 'framer-motion'
import { CheckCircle2, MapPin, StickyNote } from 'lucide-react'

const MotionBox = motion(Box)
const MotionFlex = motion(Flex)

const ringVariants = {
  hidden: { scale: 0.6, opacity: 0.6 },
  visible: (i: number) => ({
    scale: 1.6 + i * 0.4,
    opacity: 0,
    transition: { delay: 0.1 + i * 0.1, duration: 0.9, ease: 'easeOut' },
  }),
}

interface CadastroStepSucessoProps {
  nickname: string
  /** Destino do CTA primário. Default: /novo-chamado. */
  primaryHref?: string
}

/** Passo 4 — Boas-vindas com 3 próximos passos curtos (peak-end do cadastro). */
export function CadastroStepSucesso({ nickname, primaryHref = '/novo-chamado' }: CadastroStepSucessoProps) {
  return (
    <VStack spacing={6} align="stretch" textAlign="center">
      <VStack spacing={3}>
        <Box position="relative" w="72px" h="72px" mx="auto">
          {[0, 1].map((i) => (
            <MotionBox
              key={i}
              custom={i}
              variants={ringVariants}
              initial="hidden"
              animate="visible"
              position="absolute"
              top="50%"
              left="50%"
              w="72px"
              h="72px"
              borderRadius="full"
              borderWidth="2px"
              borderColor="brand.500"
              transformOrigin="center"
              style={{ translateX: '-50%', translateY: '-50%' }}
              aria-hidden
            />
          ))}
          <MotionFlex
            position="absolute"
            inset={0}
            borderRadius="full"
            bg="brand.50"
            color="brand.500"
            align="center"
            justify="center"
            boxShadow="0 8px 24px rgba(26, 86, 219, 0.18)"
            initial={{ scale: 0, opacity: 0, rotate: -10 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 18, mass: 0.7 }}
          >
            <CheckCircle2 size={40} strokeWidth={2.2} />
          </MotionFlex>
        </Box>

        <Heading as="h1" size="lg" color="gray.900">
          Bem-vindo{nickname ? `, ${nickname}` : ''}!
        </Heading>
        <Text color="gray.600" fontWeight="medium" maxW="320px" mx="auto">
          Sua conta está criada. Agora você faz parte da voz ativa da sua cidade.
        </Text>
      </VStack>

      {/* Próximos passos — anchors disparáveis ensinam o app em 5s */}
      <VStack spacing={3} align="stretch">
        <HStack
          as={NextLink}
          href={primaryHref}
          spacing={3}
          align="center"
          p={4}
          bg="gray.50"
          borderWidth="1px"
          borderColor="gray.200"
          borderRadius="card"
          _hover={{ borderColor: 'brand.300', bg: 'brand.50' }}
          _focusVisible={{ boxShadow: '0 0 0 4px rgba(26, 86, 219, 0.18)' }}
          minH="56px"
          textDecoration="none"
        >
          <Flex
            flexShrink={0}
            w="36px"
            h="36px"
            borderRadius="full"
            bg="brand.50"
            color="brand.500"
            align="center"
            justify="center"
          >
            <StickyNote size={18} strokeWidth={2.2} />
          </Flex>
          <VStack align="start" spacing={0} flex={1}>
            <Text fontWeight="bold" fontSize="sm" color="gray.900">
              Reportar um problema
            </Text>
            <Text fontSize="xs" color="gray.600">
              Buraco, iluminação, lixo — leva 30 segundos.
            </Text>
          </VStack>
        </HStack>

        <HStack
          as={NextLink}
          href="/mapa"
          spacing={3}
          align="center"
          p={4}
          bg="gray.50"
          borderWidth="1px"
          borderColor="gray.200"
          borderRadius="card"
          _hover={{ borderColor: 'brand.300', bg: 'brand.50' }}
          _focusVisible={{ boxShadow: '0 0 0 4px rgba(26, 86, 219, 0.18)' }}
          minH="56px"
          textDecoration="none"
        >
          <Flex
            flexShrink={0}
            w="36px"
            h="36px"
            borderRadius="full"
            bg="brand.50"
            color="brand.500"
            align="center"
            justify="center"
          >
            <MapPin size={18} strokeWidth={2.2} />
          </Flex>
          <VStack align="start" spacing={0} flex={1}>
            <Text fontWeight="bold" fontSize="sm" color="gray.900">
              Ver o mapa da cidade
            </Text>
            <Text fontSize="xs" color="gray.600">
              Acompanhe o que sua rua está reportando.
            </Text>
          </VStack>
        </HStack>
      </VStack>

      <Button
        as={NextLink}
        href={primaryHref}
        colorScheme="brand"
        size="lg"
        h="52px"
        borderRadius="control"
        fontWeight="bold"
      >
        Reportar meu primeiro problema
      </Button>
    </VStack>
  )
}