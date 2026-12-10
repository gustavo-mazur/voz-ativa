import React from 'react'
import { Box, Button, Divider, HStack, Image, Text, VStack } from '@chakra-ui/react'
import { MessageCircle, SendHorizonal } from 'lucide-react'
import type { UseFormHandleSubmit, UseFormWatch } from 'react-hook-form'
import type { NovoChamadoFormData } from '@/lib/chamado'
import { InfoBanner } from '@/components/ui/InfoBanner'

interface CategoriaInfo {
  icone: string
  nome: string
}

export interface NovoChamadoStepConfirmarProps {
  previewParaUsar: string | null
  categoriaAtual: CategoriaInfo | undefined
  latParaUsar: number | null
  lngParaUsar: number | null
  submitting: boolean
  uploading: boolean
  uploadError: string | null
  watch: UseFormWatch<NovoChamadoFormData>
  handleSubmit: UseFormHandleSubmit<NovoChamadoFormData>
  onSubmit: (data: NovoChamadoFormData) => Promise<void>
}

function LinhaResumo({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <Box>
      <Text fontSize="xs" fontWeight={600} color="gray.500">
        {rotulo}
      </Text>
      <Box mt={0.5}>{children}</Box>
    </Box>
  )
}

export function NovoChamadoStepConfirmar({
  previewParaUsar,
  categoriaAtual,
  latParaUsar,
  lngParaUsar,
  submitting,
  uploading,
  uploadError,
  watch,
  handleSubmit,
  onSubmit,
}: NovoChamadoStepConfirmarProps) {
  const descricao = watch('descricao')
  const endereco = watch('endereco')

  return (
    <Box as="form" onSubmit={handleSubmit(onSubmit)} noValidate>
      <VStack spacing={4} align="stretch">
        <Box bg="white" borderWidth="1px" borderColor="gray.200" borderRadius="card" overflow="hidden" shadow="sm">
          {previewParaUsar && (
            <Box position="relative">
              <Image
                src={previewParaUsar}
                alt="Foto do problema"
                width="100%"
                height="160px"
                objectFit="cover"
              />
              {categoriaAtual && (
                <HStack
                  position="absolute"
                  bottom={2}
                  left={2}
                  spacing={1.5}
                  bg="white"
                  boxShadow="md"
                  borderRadius="full"
                  px={2.5}
                  py={1}
                >
                  <Text as="span" fontSize="sm" lineHeight="1" aria-hidden>
                    {categoriaAtual.icone}
                  </Text>
                  <Text as="span" fontSize="xs" fontWeight={600} color="gray.800" whiteSpace="nowrap">
                    {categoriaAtual.nome}
                  </Text>
                </HStack>
              )}
            </Box>
          )}

          <VStack spacing={3} align="stretch" p={4} divider={<Divider borderColor="gray.100" />}>
            {!previewParaUsar && categoriaAtual && (
              <LinhaResumo rotulo="Categoria">
                <Text fontSize="sm" fontWeight={600} color="gray.900">
                  {categoriaAtual.icone} {categoriaAtual.nome}
                </Text>
              </LinhaResumo>
            )}

            <LinhaResumo rotulo="Título">
              <Text fontSize="sm" fontWeight={600} color="gray.900">
                {watch('titulo')}
              </Text>
            </LinhaResumo>

            {descricao && (
              <LinhaResumo rotulo="Descrição">
                <Text fontSize="sm" color="gray.700" noOfLines={3}>
                  {descricao}
                </Text>
              </LinhaResumo>
            )}

            <LinhaResumo rotulo="Localização">
              {endereco ? (
                <Text fontSize="sm" fontWeight={600} color="gray.900">
                  {endereco}
                </Text>
              ) : (
                <Text fontSize="xs" fontFamily="mono" color="gray.700">
                  {latParaUsar?.toFixed(5)}, {lngParaUsar?.toFixed(5)}
                </Text>
              )}
            </LinhaResumo>
          </VStack>
        </Box>

        <InfoBanner
          variante="info"
          icon={MessageCircle}
          titulo="Acompanhamento via WhatsApp"
          descricao="Você receberá mensagens no WhatsApp cadastrado a cada atualização deste chamado."
        />

        {uploadError && <InfoBanner variante="error" titulo={uploadError} />}

        <Button
          type="submit"
          colorScheme="brand"
          size="lg"
          width="full"
          isLoading={submitting || uploading}
          loadingText="Enviando chamado…"
          rightIcon={<SendHorizonal size={18} strokeWidth={2.2} />}
        >
          Enviar chamado
        </Button>
      </VStack>
    </Box>
  )
}
