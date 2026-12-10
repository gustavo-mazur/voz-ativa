import { useEffect } from 'react'
import NextLink from 'next/link'
import { Box, HStack, Text, VStack, IconButton } from '@chakra-ui/react'
import { ClipboardList, Map, User, Camera } from 'lucide-react'
import { useRouter } from 'next/router'

const items = [
  { href: '/mapa', label: 'Mapa', icon: Map },
  { href: '/meus-chamados', label: 'Meus chamados', icon: ClipboardList },
  { href: '/perfil', label: 'Perfil', icon: User },
]

function isActive(pathname: string, href: string) {
  if (href === '/mapa') return pathname === '/mapa' || pathname === '/'
  return pathname.startsWith(href)
}

export function BottomNavigation() {
  const router = useRouter()
  const showFab = router.pathname !== '/perfil'

  useEffect(() => {
    void router.prefetch?.('/novo-chamado')
  }, [router])

  return (
    <>
      {showFab ? (
        <IconButton
          as={NextLink}
          href="/novo-chamado"
          aria-label="Criar chamado"
          icon={<Camera size={26} strokeWidth={2.2} />}
          position="fixed"
          bottom="calc(env(safe-area-inset-bottom, 0px) + 80px)"
          left="50%"
          transform="translateX(-50%)"
          zIndex="fab"
          boxSize="56px"
          borderRadius="full"
          bg="brand.500"
          color="white"
          shadow="0 4px 14px rgba(0, 0, 0, 0.2)"
          _hover={{
            bg: 'brand.600',
            transform: 'translateX(-50%) scale(1.05)',
            textDecoration: 'none',
          }}
          _active={{
            bg: 'brand.700',
            transform: 'translateX(-50%) scale(0.95)',
          }}
          _focusVisible={{ boxShadow: 'outline' }}
          transition="all 0.2s"
        />
      ) : null}

      <Box
        as="nav"
        position="fixed"
        bottom={0}
        left={0}
        right={0}
        zIndex="nav"
        bg="white"
        borderTopWidth="1px"
        borderTopColor="gray.200"
        shadow="sm"
        sx={{ paddingBottom: 'env(safe-area-inset-bottom, 0)' }}
      >
        <HStack justify="space-around" px={6} h="64px" maxW="480px" mx="auto">
          {items.map((item) => {
            const Icon = item.icon
            const active = isActive(router.pathname, item.href)

            return (
              <VStack
                key={item.href}
                as={NextLink}
                href={item.href}
                spacing={1}
                minW="64px"
                minH="48px"
                justify="center"
                color={active ? 'brand.500' : 'gray.500'}
                fontWeight={active ? 'semibold' : 'medium'}
                aria-current={active ? 'page' : undefined}
                _hover={{ color: 'brand.500', textDecoration: 'none' }}
              >
                <Icon size={24} strokeWidth={active ? 2.4 : 2} />
                <Text as="span" fontSize="xs" lineHeight="1">
                  {item.label}
                </Text>
              </VStack>
            )
          })}
        </HStack>
      </Box>
    </>
  )
}
