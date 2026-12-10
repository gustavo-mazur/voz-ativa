import Head from 'next/head'
import dynamic from 'next/dynamic'
import { Box } from '@chakra-ui/react'

const MapaEmbedReal = dynamic(() => import('@/components/MapaEmbedReal'), {
  ssr: false,
  loading: () => <Box h="100vh" w="100vw" bg="gray.50" />,
})

export default function EmbedMapaPage() {
  return (
    <>
      <Head>
        <title>Transparência Municipal — Voz Ativa</title>
        <meta name="robots" content="noindex" />
      </Head>
      <Box w="100vw" h="100vh" overflow="hidden" position="relative">
        <MapaEmbedReal />
      </Box>
    </>
  )
}
