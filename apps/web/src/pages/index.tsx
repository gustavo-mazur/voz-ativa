import Head from 'next/head'
import NextLink from 'next/link'
import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { Box, Button, Text, HStack, Skeleton, VStack, IconButton, Flex } from '@chakra-ui/react'
import { Megaphone, X } from 'lucide-react'
import { useMunicipioConfig } from '@/hooks/useMunicipioConfig'
import { ContadorMunicipio } from '@/components/ContadorMunicipio'
import { MapHeaderOverlay } from '@/components/MapHeaderOverlay'

// Importa o mapa de forma dinâmica para evitar erros de renderização Server-side (SSR)
const MapaPublicoReal = dynamic(() => import('@/components/MapaPublicoReal'), {
  ssr: false,
  loading: () => <Skeleton w="100vw" h="100dvh" minH="100vh" startColor="gray.100" endColor="gray.200" />,
})

const INTRO_KEY = 'vozativa:home_intro_dismissed'

export default function Home() {
  const municipio = useMunicipioConfig()
  const [showIntro, setShowIntro] = useState(false)

  // Aparece só na primeira vez (até o cidadão descartar); não incomoda quem já usa.
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      setShowIntro(window.localStorage.getItem(INTRO_KEY) !== '1')
    } catch {
      setShowIntro(true)
    }
  }, [])

  const dismissIntro = () => {
    setShowIntro(false)
    try {
      window.localStorage.setItem(INTRO_KEY, '1')
    } catch {
      // ignora se o storage estiver bloqueado
    }
  }

  const nomeMunicipio = municipio?.nome ?? 'Sua cidade'

  return (
    <>
      <Head>
        <title>{`${municipio?.nome ?? 'Voz Ativa'} — Voz Ativa`}</title>
        <meta
          name="description"
          content="Colabore com a prefeitura reportando buracos, problemas de iluminação e zeladoria"
        />
      </Head>

      <Box w="100vw" h="100dvh" minH="100vh" position="relative" overflow="hidden">
        {/* 1. O Mapa de Fundo — filtros escondidos enquanto o intro está aberto */}
        <MapaPublicoReal ocultarFiltros={showIntro} />

        {/* 2. Header Flutuante (Login / Perfil) */}
        <MapHeaderOverlay />

        {/* 3. Proposta de valor (first-run) — explica o app em 5s */}
        {showIntro ? (
          <Box
            position="absolute"
            top="calc(env(safe-area-inset-top, 0px) + 64px)"
            left={3}
            right={3}
            mx="auto"
            maxW="440px"
            zIndex="mapOverlay"
          >
            <Box
              bg="white"
              borderWidth="1px"
              borderColor="gray.200"
              borderRadius="card"
              boxShadow="md"
              p={4}
              position="relative"
            >
              <IconButton
                aria-label="Fechar"
                icon={<X size={16} strokeWidth={2.4} />}
                position="absolute"
                top={2}
                right={2}
                size="sm"
                variant="ghost"
                color="gray.500"
                minW="32px"
                h="32px"
                borderRadius="full"
                _hover={{ bg: 'gray.100', color: 'gray.700' }}
                onClick={dismissIntro}
              />
              <HStack align="start" spacing={3} pr={6}>
                <Flex
                  flexShrink={0}
                  w="40px"
                  h="40px"
                  borderRadius="full"
                  bg="brand.50"
                  color="brand.500"
                  align="center"
                  justify="center"
                >
                  <Megaphone size={20} strokeWidth={2.2} />
                </Flex>
                <VStack align="start" spacing={1} flex={1}>
                  <Text fontSize="sm" fontWeight="extrabold" color="gray.900" lineHeight="1.25">
                    {nomeMunicipio} precisa de você
                  </Text>
                  <Text fontSize="xs" color="gray.600" lineHeight="1.4">
                    Reporte buracos, iluminação quebrada e outros problemas da sua rua. Leva 30 segundos.
                  </Text>
                </VStack>
              </HStack>
              <Button
                as={NextLink}
                href="/novo-chamado"
                colorScheme="brand"
                size="sm"
                w="full"
                h="44px"
                mt={3}
                borderRadius="control"
                fontWeight="bold"
              >
                Reportar um problema
              </Button>
            </Box>
          </Box>
        ) : null}

        {/* 4. Contador do Município (Canto Inferior Esquerdo)
            Em telas estreitas sobe acima do FAB (que flutua centralizado a 80px
            do rodapé) para não esconder o número do meio. */}
        <Box
          position="absolute"
          bottom={{
            base: 'calc(env(safe-area-inset-bottom, 0px) + 152px)',
            md: 'calc(env(safe-area-inset-bottom, 0px) + 88px)',
          }}
          left={3}
          right={{ base: 3, sm: 'auto' }}
          zIndex="mapOverlay"
          maxW={{ base: 'calc(100vw - 24px)', sm: '320px' }}
        >
          <ContadorMunicipio />
        </Box>

      </Box>
    </>
  )
}
