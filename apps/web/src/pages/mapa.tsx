import dynamic from 'next/dynamic'
import Head from 'next/head'
import { Box, Skeleton } from '@chakra-ui/react'
import { MapHeaderOverlay } from '@/components/MapHeaderOverlay'

const MapaComponente = dynamic(() => import('@/components/MapaPublicoReal'), {
  ssr: false,
  loading: () => (
    <Skeleton w="100%" h="100%" startColor="gray.100" endColor="gray.200" />
  ),
})

export default function MapaPage() {
  return (
    <>
      <Head>
        <title>Mapa Público — Voz Ativa</title>
        <meta
          name="description"
          content="Veja as ocorrências e resoluções em sua cidade"
        />
      </Head>

      <Box w="100vw" h="100dvh" minH="100vh" position="relative" overflow="hidden">
        <MapaComponente />
        <MapHeaderOverlay />
      </Box>
    </>
  )
}
