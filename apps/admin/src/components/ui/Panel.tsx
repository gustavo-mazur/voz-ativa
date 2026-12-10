import type { ReactNode } from 'react'
import { Box, Flex, Heading } from '@chakra-ui/react'

interface PanelProps {
  /** Título do bloco, exibido no cabeçalho do cartão */
  title: string
  /** Conteúdo opcional alinhado à direita do título (filtros, badges) */
  action?: ReactNode
  children: ReactNode
}

/** Cartão padrão dos blocos do dashboard: borda sólida, cabeçalho próprio e sombra suave. */
export function Panel({ title, action, children }: PanelProps) {
  return (
    <Box
      bg="white"
      borderWidth="1px"
      borderColor="gray.200"
      borderRadius="xl"
      shadow="card"
      overflow="hidden"
      display="flex"
      flexDirection="column"
    >
      <Flex
        px={5}
        py={3.5}
        align="center"
        justify="space-between"
        borderBottomWidth="1px"
        borderBottomColor="gray.100"
      >
        <Heading
          as="h2"
          fontSize="xs"
          fontWeight={700}
          textTransform="uppercase"
          letterSpacing="0.08em"
          color="gray.600"
        >
          {title}
        </Heading>
        {action}
      </Flex>
      <Box p={5} flex={1}>
        {children}
      </Box>
    </Box>
  )
}
