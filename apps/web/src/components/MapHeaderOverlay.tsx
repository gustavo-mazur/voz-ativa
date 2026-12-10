import NextLink from 'next/link'
import { Avatar, Box, Button, HStack, Text } from '@chakra-ui/react'
import { useAuthStore } from '@/stores/authStore'

/**
 * Header flutuante sobre o mapa (login/perfil), compartilhado entre a Home ("/")
 * e o Mapa Público ("/mapa") para manter o mesmo vocabulário nas duas telas.
 */
export function MapHeaderOverlay() {
  const { user, perfil } = useAuthStore()

  return (
    <Box
      position="absolute"
      top="calc(env(safe-area-inset-top, 0px) + 12px)"
      right={3}
      zIndex="mapHeader"
    >
      {user && perfil ? (
        <Button
          as={NextLink}
          href="/perfil"
          variant="solid"
          colorScheme="whiteAlpha"
          bg="white"
          shadow="lg"
          borderRadius="control"
          size="sm"
          minH="42px"
          px={3}
          _hover={{ bg: 'gray.50' }}
        >
          <HStack spacing={2}>
            <Avatar size="xs" name={perfil.nickname} bg="brand.500" />
            <Text
              fontSize="xs"
              fontWeight="bold"
              color="gray.700"
              display={{ base: 'none', sm: 'block' }}
            >
              {perfil.nickname}
            </Text>
          </HStack>
        </Button>
      ) : (
        <Button
          as={NextLink}
          href="/login"
          size="sm"
          minH="42px"
          px={4}
          colorScheme="brand"
          shadow="lg"
          borderRadius="control"
          fontSize="sm"
        >
          Entrar
        </Button>
      )}
    </Box>
  )
}
