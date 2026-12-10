import NextLink from 'next/link'
import { useRouter } from 'next/router'
import type { ReactNode } from 'react'
import {
  Badge,
  Box,
  Button,
  Drawer,
  DrawerContent,
  DrawerOverlay,
  Flex,
  Heading,
  HStack,
  IconButton,
  Spacer,
  Text,
  useDisclosure,
  VStack,
} from '@chakra-ui/react'
import {
  ArrowLeft,
  BarChart3,
  Bell,
  History,
  LogOut,
  Menu,
  TriangleAlert,
  UserCog,
} from 'lucide-react'
import { useAdminAuthStore } from '@/stores/adminAuthStore'

const SIDEBAR_WIDTH = '264px'
const SIDEBAR_BG = 'linear-gradient(180deg, #0C1430 0%, #080D1D 100%)'

const NAV_ITEMS = [
  { href: '/', label: 'Incidentes', icon: TriangleAlert },
  { href: '/dashboard', label: 'Dashboard Geral', icon: BarChart3 },
  { href: '/historico', label: 'Histórico', icon: History },
  { href: '/notificacoes', label: 'Notificações', icon: Bell },
]

const ROLE_LABEL: Record<string, string> = {
  OPERADOR: 'Operador',
  GESTOR: 'Gestor',
  SUPERADMIN: 'Superadmin',
}

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/' || pathname.startsWith('/incidentes')
  return pathname.startsWith(href)
}

/** Conteúdo da sidebar — usado na coluna fixa (desktop) e no drawer (mobile). */
function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter()
  const perfil = useAdminAuthStore((s) => s.perfil)
  const admin = useAdminAuthStore((s) => s.admin)
  const signOut = useAdminAuthStore((s) => s.signOut)

  async function handleSignOut() {
    await signOut()
    void router.push('/login')
  }

  return (
    <Flex direction="column" h="full">
      {/* Identidade */}
      <HStack px={5} pt={6} pb={5} spacing={3}>
        <Flex
          w="40px"
          h="40px"
          borderRadius="lg"
          bg="brand.500"
          color="white"
          align="center"
          justify="center"
          fontFamily="mono"
          fontWeight={800}
          fontSize="sm"
          flexShrink={0}
          boxShadow="inset 0 1px 0 rgba(255,255,255,0.25), 0 8px 18px rgba(26,86,219,0.45)"
        >
          VA
        </Flex>
        <Box minW={0}>
          <Text color="white" fontWeight={700} fontSize="md" letterSpacing="-0.01em" lineHeight={1.2}>
            Voz Ativa
          </Text>
          <Text color="whiteAlpha.600" fontSize="xs" noOfLines={1}>
            Painel da Prefeitura
          </Text>
        </Box>
      </HStack>

      <Box mx={5} h="1px" bg="whiteAlpha.100" />

      {/* Navegação */}
      <Box px={3} pt={5} pb={2} flex={1} overflowY="auto">
        <Text
          px={3}
          pb={2}
          fontSize="2xs"
          fontWeight={700}
          textTransform="uppercase"
          letterSpacing="0.14em"
          color="whiteAlpha.500"
        >
          Gestão
        </Text>
        <VStack as="nav" spacing={1} align="stretch" aria-label="Navegação principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = isActive(router.pathname, item.href)
            return (
              <HStack
                key={item.href}
                as={NextLink}
                href={item.href}
                onClick={onNavigate}
                position="relative"
                spacing={3}
                px={3}
                py={2.5}
                borderRadius="lg"
                bg={active ? 'whiteAlpha.100' : 'transparent'}
                color={active ? 'white' : 'whiteAlpha.700'}
                fontWeight={active ? 600 : 500}
                aria-current={active ? 'page' : undefined}
                transition="background 0.15s, color 0.15s"
                _hover={{ bg: 'whiteAlpha.100', color: 'white', textDecoration: 'none' }}
              >
                {active ? (
                  <Box
                    position="absolute"
                    left="-12px"
                    top="50%"
                    transform="translateY(-50%)"
                    w="3px"
                    h="20px"
                    borderRightRadius="full"
                    bg="brand.400"
                  />
                ) : null}
                <Box color={active ? 'brand.300' : 'inherit'}>
                  <Icon size={19} strokeWidth={active ? 2.4 : 2} />
                </Box>
                <Text as="span" fontSize="sm">
                  {item.label}
                </Text>
              </HStack>
            )
          })}
          {perfil?.role === 'SUPERADMIN' ? (() => {
            const active = isActive(router.pathname, '/admins')
            return (
              <HStack
                as={NextLink}
                href="/admins"
                onClick={onNavigate}
                position="relative"
                spacing={3}
                px={3}
                py={2.5}
                borderRadius="lg"
                bg={active ? 'whiteAlpha.100' : 'transparent'}
                color={active ? 'white' : 'whiteAlpha.700'}
                fontWeight={active ? 600 : 500}
                aria-current={active ? 'page' : undefined}
                transition="background 0.15s, color 0.15s"
                _hover={{ bg: 'whiteAlpha.100', color: 'white', textDecoration: 'none' }}
              >
                {active ? (
                  <Box
                    position="absolute"
                    left="-12px"
                    top="50%"
                    transform="translateY(-50%)"
                    w="3px"
                    h="20px"
                    borderRightRadius="full"
                    bg="brand.400"
                  />
                ) : null}
                <Box color={active ? 'brand.300' : 'inherit'}>
                  <UserCog size={19} strokeWidth={active ? 2.4 : 2} />
                </Box>
                <Text as="span" fontSize="sm">Admins</Text>
              </HStack>
            )
          })() : null}
        </VStack>
      </Box>

      {/* Sessão */}
      <Box px={5} py={4} borderTopWidth="1px" borderTopColor="whiteAlpha.100">
        <Text fontSize="sm" fontWeight={600} color="white" noOfLines={1}>
          {admin?.email ?? 'Sessão ativa'}
        </Text>
        {perfil ? (
          <Badge mt={1.5} bg="whiteAlpha.200" color="brand.200" fontSize="2xs">
            {ROLE_LABEL[perfil.role] ?? perfil.role}
          </Badge>
        ) : null}
        <Button
          mt={4}
          w="full"
          size="sm"
          variant="ghost"
          leftIcon={<LogOut size={16} />}
          color="red.300"
          _hover={{ bg: 'whiteAlpha.100', color: 'red.200' }}
          onClick={() => void handleSignOut()}
        >
          Sair
        </Button>
      </Box>
    </Flex>
  )
}

interface AdminLayoutProps {
  /** Título da página, exibido na barra superior */
  title: string
  /** Ações contextuais da aba atual, exibidas à direita na barra superior */
  actions?: ReactNode
  /** Quando definido, exibe seta de voltar antes do título (páginas de detalhe) */
  onBack?: () => void
  children: ReactNode
}

export function AdminLayout({ title, actions, onBack, children }: AdminLayoutProps) {
  const { isOpen, onOpen, onClose } = useDisclosure()

  return (
    <Flex minH="100vh" bg="#F4F6FA">
      {/* Sidebar fixa (desktop) */}
      <Box
        as="aside"
        position="fixed"
        top={0}
        bottom={0}
        left={0}
        w={SIDEBAR_WIDTH}
        display={{ base: 'none', lg: 'block' }}
        bgImage={SIDEBAR_BG}
        borderRightWidth="1px"
        borderRightColor="whiteAlpha.100"
        zIndex="docked"
      >
        <SidebarContent />
      </Box>

      {/* Drawer (mobile) */}
      <Drawer isOpen={isOpen} placement="left" onClose={onClose}>
        <DrawerOverlay />
        <DrawerContent maxW={SIDEBAR_WIDTH} bgImage={SIDEBAR_BG}>
          <SidebarContent onNavigate={onClose} />
        </DrawerContent>
      </Drawer>

      {/* Área de conteúdo */}
      <Flex direction="column" flex={1} minW={0} ml={{ base: 0, lg: SIDEBAR_WIDTH }}>
        <Flex
          as="header"
          position="sticky"
          top={0}
          zIndex="sticky"
          align="center"
          gap={2}
          h="64px"
          px={{ base: 3, md: 6 }}
          bg="rgba(255, 255, 255, 0.85)"
          backdropFilter="saturate(180%) blur(8px)"
          borderBottomWidth="1px"
          borderBottomColor="gray.200"
        >
          <IconButton
            aria-label="Abrir menu de navegação"
            icon={<Menu size={22} />}
            variant="ghost"
            display={{ base: 'inline-flex', lg: 'none' }}
            onClick={onOpen}
          />
          {onBack ? (
            <IconButton
              aria-label="Voltar"
              icon={<ArrowLeft size={20} />}
              variant="ghost"
              size="sm"
              onClick={onBack}
            />
          ) : null}
          <Heading as="h1" size="md" noOfLines={1} color="gray.900">
            {title}
          </Heading>
          <Spacer />
          {actions ? (
            <HStack spacing={2} wrap="wrap" justify="end">
              {actions}
            </HStack>
          ) : null}
        </Flex>

        <Box as="main" flex={1}>
          {children}
        </Box>
      </Flex>
    </Flex>
  )
}
