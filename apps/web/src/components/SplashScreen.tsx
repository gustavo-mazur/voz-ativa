import { Box, Center, Spinner, VStack } from '@chakra-ui/react'
import { motion } from 'framer-motion'
import { UtfprBadge } from '@/components/UtfprBadge'

const MotionBox = motion(Box)

/** Tela de boot — cobre a checagem inicial de sessão (useAuthStore.loading)
 *  para que o app não pisque num mapa vazio/skeleton antes de saber se há
 *  usuário logado. Some sozinha assim que `loading` vira false; nunca mais
 *  reaparece na mesma sessão, então não precisa lidar com re-entradas.
 */
export function SplashScreen() {
  return (
    <MotionBox
      position="fixed"
      inset={0}
      bg="white"
      zIndex="splash"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
    >
      <Center h="100dvh" px={6}>
        <VStack spacing={10}>
          <VStack spacing={4}>
            <Box
              alignItems="center"
              bg="brand.500"
              borderRadius="control"
              color="white"
              display="inline-flex"
              fontSize="lg"
              fontWeight="800"
              h="56px"
              justifyContent="center"
              minW="56px"
              px={5}
            >
              Voz Ativa
            </Box>
            <Spinner size="sm" color="brand.400" thickness="2px" speed="0.6s" />
          </VStack>

          <Box
            position="fixed"
            left="50%"
            bottom="calc(env(safe-area-inset-bottom, 0px) + 32px)"
            transform="translateX(-50%)"
          >
            <UtfprBadge width={140} />
          </Box>
        </VStack>
      </Center>
    </MotionBox>
  )
}
