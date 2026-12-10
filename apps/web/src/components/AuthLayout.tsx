import { Box, Container, Heading, IconButton, Text, VStack } from '@chakra-ui/react'
import { ArrowLeft } from 'lucide-react'
// Singleton em vez de useRouter(): o handler só roda no clique e o hook
// exigiria router montado em todo teste que renderiza o layout.
import Router from 'next/router'
import type { ReactNode } from 'react'
import { getPreviousRoute } from '@/lib/navigation'
import { UtfprBadge } from '@/components/UtfprBadge'

interface AuthLayoutProps {
  title: string
  subtitle: string
  /** Exibe botão voltar no topo; rota de fallback quando não há histórico */
  voltarPara?: string
  children: ReactNode
}

export function AuthLayout({ title, subtitle, voltarPara, children }: AuthLayoutProps) {
  const handleVoltar = () => {
    if (getPreviousRoute()) {
      Router.back()
    } else if (voltarPara) {
      void Router.push(voltarPara)
    }
  }

  return (
    <Box
      minH="100dvh"
      bg="white"
      px={5}
      pt="calc(env(safe-area-inset-top, 0px) + 12px)"
      pb="calc(env(safe-area-inset-bottom, 0px) + 24px)"
    >
      <Container maxW="sm" p={0}>
        <VStack spacing={8} align="stretch">
          <Box>
            {voltarPara ? (
              <IconButton
                aria-label="Voltar"
                icon={<ArrowLeft size={22} strokeWidth={2.2} />}
                variant="ghost"
                color="gray.700"
                boxSize="44px"
                minW="44px"
                borderRadius="full"
                ml={-3}
                mb={3}
                onClick={handleVoltar}
              />
            ) : (
              <Box h={{ base: 4, md: 8 }} />
            )}

            <Box
              alignItems="center"
              bg="brand.500"
              borderRadius="control"
              color="white"
              display="inline-flex"
              fontSize="sm"
              fontWeight="700"
              h="36px"
              justifyContent="center"
              minW="36px"
              px={3}
            >
              Voz Ativa
            </Box>

            <Heading
              as="h1"
              color="#111827"
              fontSize={{ base: '3xl', md: '4xl' }}
              fontWeight="800"
              letterSpacing="-0.022em"
              lineHeight="1.08"
              mt={8}
            >
              {title}
            </Heading>
            <Text color="#6b7280" fontSize="md" lineHeight="24px" mt={3}>
              {subtitle}
            </Text>
          </Box>

          <Box>{children}</Box>

          <Box pt={4}>
            <UtfprBadge />
          </Box>
        </VStack>
      </Container>
    </Box>
  )
}
