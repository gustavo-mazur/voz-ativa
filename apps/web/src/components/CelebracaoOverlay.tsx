import NextLink from 'next/link'
import {
  Box,
  Button,
  Flex,
  Heading,
  Modal,
  ModalContent,
  ModalOverlay,
  Text,
  VStack,
} from '@chakra-ui/react'
import { motion } from 'framer-motion'
import { CheckCircle2 } from 'lucide-react'
import { calcularProgressao } from '@/lib/gamificacao'

interface CelebracaoOverlayProps {
  isOpen: boolean
  onClose: () => void
  totalResolvidos: number
}

const MotionBox = motion(Box)
const MotionFlex = motion(Flex)

const tapVariants = {
  hidden: { scale: 0, opacity: 0, rotate: -12 },
  visible: {
    scale: 1,
    opacity: 1,
    rotate: 0,
    transition: { type: 'spring', stiffness: 280, damping: 18, mass: 0.7 },
  },
}

const ringVariants = {
  hidden: { scale: 0.6, opacity: 0.6 },
  visible: (i: number) => ({
    scale: 1.6 + i * 0.4,
    opacity: 0,
    transition: { delay: 0.15 + i * 0.1, duration: 0.9, ease: 'easeOut' },
  }),
}

export function CelebracaoOverlay({
  isOpen,
  onClose,
  totalResolvidos,
}: CelebracaoOverlayProps) {
  const progresso = calcularProgressao(totalResolvidos)
  const plural = totalResolvidos !== 1 ? 's' : ''

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered size="xs">
      <ModalOverlay bg="blackAlpha.800" backdropFilter="blur(8px)" />
      <ModalContent p={6} textAlign="center" borderRadius="2xl" mx={4}>
        <VStack spacing={4}>
          {/* Marca: anel concêntrico pulsante + selo cívico (sem emoji). */}
          <Box position="relative" w="96px" h="96px" mx="auto">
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
                borderColor="green.500"
                transformOrigin="center"
                style={{ translateX: '-50%', translateY: '-50%' }}
                aria-hidden
              />
            ))}
            <MotionFlex
              variants={tapVariants}
              initial="hidden"
              animate="visible"
              position="absolute"
              top="50%"
              left="50%"
              w="72px"
              h="72px"
              align="center"
              justify="center"
              borderRadius="full"
              bg="green.50"
              color="green.500"
              boxShadow="0 8px 24px rgba(5, 122, 85, 0.18)"
              style={{ translateX: '-50%', translateY: '-50%' }}
            >
              <CheckCircle2 size={36} strokeWidth={2.2} />
            </MotionFlex>
          </Box>

          <Heading size="md" color="gray.800">
            Seu chamado foi resolvido!
          </Heading>

          <MotionBox
            py={2}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.3 }}
          >
            <Text fontSize="lg" fontWeight="bold">
              {progresso.icone} {progresso.titulo}
            </Text>
            <Text fontSize="sm" color="gray.600" mt={1}>
              Você ajudou a resolver {totalResolvidos} problema{plural} em sua
              cidade
            </Text>
          </MotionBox>

          <Button
            as={NextLink}
            href="/perfil"
            colorScheme="brand"
            w="100%"
            size="md"
            minH="44px"
            borderRadius="control"
            fontWeight="bold"
          >
            Ver meu perfil
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            color="gray.600"
            minH="40px"
          >
            Fechar
          </Button>
        </VStack>
      </ModalContent>
    </Modal>
  )
}
