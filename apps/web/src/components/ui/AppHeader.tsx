// Singleton em vez de useRouter(): o handler só roda no clique e o hook
// exigiria router montado em todo teste que renderiza o header.
import Router from 'next/router'
import type { ReactNode } from 'react'
import { Box, Flex, Heading, IconButton } from '@chakra-ui/react'
import { ArrowLeft } from 'lucide-react'
import { getPreviousRoute } from '@/lib/navigation'

interface AppHeaderProps {
  titulo: string
  /**
   * Habilita o botão voltar. Usa router.back() quando há histórico na sessão;
   * em deep link (sem histórico) navega pra esta rota.
   */
  voltarPara?: string
  /** Slot à direita (ex.: <ProfileIconLink />) */
  acao?: ReactNode
  /** Largura do conteúdo da tela, pra alinhar as gutters (default: md) */
  larguraConteudo?: 'sm' | 'md'
}

/**
 * Barra de app padrão das telas internas: fixa no topo via sticky, respeita a
 * safe area do notch, botão voltar com área de toque de 44px e título sempre
 * centralizado independente dos slots laterais.
 */
export function AppHeader({ titulo, voltarPara, acao, larguraConteudo = 'md' }: AppHeaderProps) {
  const handleVoltar = () => {
    if (getPreviousRoute()) {
      Router.back()
    } else if (voltarPara) {
      void Router.push(voltarPara)
    }
  }

  return (
    <Box
      as="header"
      position="sticky"
      top={0}
      zIndex="sticky"
      bg="white"
      borderBottomWidth="1px"
      borderBottomColor="gray.100"
      sx={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      <Flex
        align="center"
        justify="space-between"
        h="56px"
        px={2}
        maxW={larguraConteudo}
        mx="auto"
        position="relative"
      >
        {voltarPara ? (
          <IconButton
            aria-label="Voltar"
            icon={<ArrowLeft size={22} strokeWidth={2.2} />}
            variant="ghost"
            color="gray.700"
            boxSize="44px"
            minW="44px"
            borderRadius="full"
            onClick={handleVoltar}
          />
        ) : (
          <Box boxSize="44px" flexShrink={0} aria-hidden />
        )}

        <Heading
          as="h1"
          position="absolute"
          left="50%"
          transform="translateX(-50%)"
          fontSize="md"
          fontWeight={600}
          color="gray.800"
          noOfLines={1}
          maxW="60%"
          textAlign="center"
        >
          {titulo}
        </Heading>

        {acao ?? <Box boxSize="44px" flexShrink={0} aria-hidden />}
      </Flex>
    </Box>
  )
}
