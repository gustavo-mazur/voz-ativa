import Head from 'next/head'
import {
  Box,
  Container,
  Divider,
  Heading,
  Text,
  VStack,
} from '@chakra-ui/react'
import { AppHeader } from '@/components/ui/AppHeader'

export default function TermosPage() {
  return (
    <>
      <Head>
        <title>Termos de Uso e Política de Privacidade — Voz Ativa</title>
        <meta
          name="description"
          content="Termos de uso e política de privacidade do aplicativo Urbana"
        />
      </Head>

      <AppHeader titulo="Termos e privacidade" voltarPara="/cadastro" />

      <Container maxW="md" pt={6} pb="calc(env(safe-area-inset-bottom, 0px) + 40px)">
        <VStack spacing={6} align="stretch">
          <Heading as="h2" size="md">
            Termos de Uso e Política de Privacidade
          </Heading>

          <Text color="gray.600" fontSize="sm">
            Última atualização: maio de 2026
          </Text>

          <Divider />

          <Box>
            <Heading as="h2" size="sm" mb={2}>
              1. Dados coletados
            </Heading>
            <Text fontSize="sm" color="gray.700">
              O Urbana coleta seu e-mail, nickname e número de telefone
              (WhatsApp) para permitir o reporte de problemas urbanos e o envio
              de notificações sobre o status do seu chamado. Não coletamos CPF,
              endereço residencial ou qualquer outro dado sensível além do
              necessário para a prestação do serviço.
            </Text>
          </Box>

          <Box>
            <Heading as="h2" size="sm" mb={2}>
              2. Uso dos dados
            </Heading>
            <Text fontSize="sm" color="gray.700">
              Seus dados são utilizados exclusivamente para: identificação na
              plataforma, envio de atualizações sobre seus chamados via WhatsApp
              e comunicação com a prefeitura do seu município. Não
              comercializamos nem compartilhamos seus dados com terceiros além
              do município responsável.
            </Text>
          </Box>

          <Box>
            <Heading as="h2" size="sm" mb={2}>
              3. Fotos e localização
            </Heading>
            <Text fontSize="sm" color="gray.700">
              As fotos enviadas e a localização GPS dos chamados são utilizadas
              para identificar e resolver o problema reportado. Chamados ainda
              não resolvidos são exibidos no mapa apenas como pontos, sem foto
              ou descrição (proteção LGPD).
            </Text>
          </Box>

          <Box>
            <Heading as="h2" size="sm" mb={2}>
              4. Seus direitos (LGPD)
            </Heading>
            <Text fontSize="sm" color="gray.700">
              Conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018), você
              tem direito a acessar, corrigir ou solicitar a exclusão dos seus
              dados a qualquer momento. Para exercer esses direitos, entre em
              contato com o município através do aplicativo.
            </Text>
          </Box>

        </VStack>
      </Container>
    </>
  )
}
