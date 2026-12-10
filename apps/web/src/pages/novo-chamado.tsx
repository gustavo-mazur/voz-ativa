import Head from 'next/head'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import {
  Box,
  Button,
  Container,
  Heading,
  HStack,
  IconButton,
  Text,
  useToast,
  VStack,
  useDisclosure,
  AlertDialog,
  AlertDialogOverlay,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogBody,
  AlertDialogFooter
} from '@chakra-ui/react'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { InfoBanner } from '@/components/ui/InfoBanner'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useAuthStore } from '@/stores/authStore'
import { useGeolocation } from '@/hooks/useGeolocation'
import { usePhotoUpload } from '@/hooks/usePhotoUpload'
import { useCamera } from '@/hooks/useCamera'
import { useCategorias } from '@/hooks/useCategorias'
import { parseCoordenadaManual, novoChamadoSchema, type NovoChamadoFormData } from '@/lib/chamado'
import { useMunicipioConfig } from '@/hooks/useMunicipioConfig'
import { geocodeAddress } from '@/lib/geocoding'
import { useNovoChamadoNavigation, type WizardStep } from '@/hooks/useNovoChamadoNavigation'
import { useNovoChamadoSubmit } from '@/hooks/useNovoChamadoSubmit'
import { NovoChamadoStepFoto } from '@/components/wizard/NovoChamadoStepFoto'
import { NovoChamadoStepCategoria } from '@/components/wizard/NovoChamadoStepCategoria'
import { NovoChamadoStepDetalhes } from '@/components/wizard/NovoChamadoStepDetalhes'
import { NovoChamadoStepConfirmar } from '@/components/wizard/NovoChamadoStepConfirmar'
import { NovoChamadoStepSucesso } from '@/components/wizard/NovoChamadoStepSucesso'

const steps: Array<{ key: Exclude<WizardStep, 'sucesso'>; label: string; titulo: string; subtitulo: string }> = [
  { key: 'foto', label: 'Foto', titulo: 'Registre o problema', subtitulo: 'Uma foto clara ajuda a equipe a entender a situação.' },
  { key: 'categoria', label: 'Categoria', titulo: 'Escolha a categoria', subtitulo: 'Selecione o tipo que melhor descreve o problema.' },
  { key: 'detalhes', label: 'Detalhes', titulo: 'Detalhes e localização', subtitulo: 'Dê um título e confirme onde o problema está.' },
  { key: 'confirmar', label: 'Confirmar', titulo: 'Confira e envie', subtitulo: 'Revise as informações antes de enviar à prefeitura.' },
]

export default function NovoChamadoPage() {
  const toast = useToast()
  const router = useRouter()
  const cancelDialog = useDisclosure()
  const cancelRef = useRef<HTMLButtonElement>(null)
  const { user, perfil, loading: loadingAuth } = useAuthStore()
  const municipio = useMunicipioConfig()
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<string | null>(null)
  const [categoriaError, setCategoriaError] = useState<string | null>(null)
  const [geocoding, setGeocoding] = useState(false)
  const [resolvedCoords, setResolvedCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [forceAddressFallback, setForceAddressFallback] = useState(false)
  const geo = useGeolocation()
  const camera = useCamera()
  const { upload, uploading, error: uploadError } = usePhotoUpload()
  const { data: categorias, error: categoriasError, isLoading: loadingCategorias } = useCategorias()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [fallbackFile, setFallbackFile] = useState<File | null>(null)
  const [fallbackPreview, setFallbackPreview] = useState<string | null>(null)

  const { register, handleSubmit, trigger, watch, setValue, formState: { errors } } = useForm<NovoChamadoFormData>({ resolver: zodResolver(novoChamadoSchema) })

  const { supported, capturedFile, startCamera, retakePhoto, stopCamera, capturedPreview, error: cameraError, videoRef } = camera

  const fotoParaUsar = capturedFile ?? fallbackFile
  const previewParaUsar = capturedPreview ?? fallbackPreview
  const latParaUsar = resolvedCoords?.lat ?? (forceAddressFallback ? null : geo.lat) ?? parseCoordenadaManual(watch('latManual'))
  const lngParaUsar = resolvedCoords?.lng ?? (forceAddressFallback ? null : geo.lng) ?? parseCoordenadaManual(watch('lngManual'))
  const categoriaAtual = (categorias ?? []).find((cat) => cat.id === categoriaSelecionada)

  const temDadosPreenchidos =
    !!fotoParaUsar || !!categoriaSelecionada || !!watch('titulo') || !!watch('endereco')

  const handleCancelar = () => {
    if (temDadosPreenchidos) cancelDialog.onOpen()
    else void router.push('/')
  }

  const confirmarDescarte = () => {
    cancelDialog.onClose()
    void router.push('/')
  }

  const { step, setStep, stepError, setStepError, goBack, goNext } = useNovoChamadoNavigation({ trigger, watch, fotoParaUsar, categoriaSelecionada, categoriasError, setCategoriaError, latParaUsar, lngParaUsar, setGeocoding, setResolvedCoords })
  const { submitting, protocoloGerado, pendente, onSubmit } = useNovoChamadoSubmit({ user, perfil, fotoParaUsar, categoriaSelecionada, latParaUsar, lngParaUsar, setStep, setCategoriaError, setStepError, upload })

  const currentStepIndex = steps.findIndex((item) => item.key === step)
  const progressValue = step === 'sucesso' ? 100 : ((currentStepIndex + 1) / steps.length) * 100

  useEffect(() => {
    if (supported && !capturedFile && !fallbackFile) void startCamera()
  }, [supported, capturedFile, fallbackFile, startCamera])

  useEffect(() => () => { if (fallbackPreview) URL.revokeObjectURL(fallbackPreview) }, [fallbackPreview])

  const handleTrocarFoto = () => { if (supported) retakePhoto(); if (fallbackPreview) URL.revokeObjectURL(fallbackPreview); setFallbackFile(null); setFallbackPreview(null) }
  const handleFallbackChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return; if (fallbackPreview) URL.revokeObjectURL(fallbackPreview)
    setFallbackFile(file); setFallbackPreview(URL.createObjectURL(file)); setStepError(null); stopCamera()
  }

  const handleCopyProtocolo = async () => {
    if (!protocoloGerado) return
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(protocoloGerado)
      else { const t = document.createElement('textarea'); t.value = protocoloGerado; t.style.opacity = '0'; document.body.appendChild(t); t.select(); document.execCommand('copy'); document.body.removeChild(t) }
      toast({ title: 'Protocolo copiado!', status: 'success', duration: 2000, isClosable: true })
    } catch { toast({ title: 'Erro ao copiar', description: 'Por favor, copie manualmente: ' + protocoloGerado, status: 'error', duration: 4000, isClosable: true }) }
  }

  return (
    <>
      <Head><title>Novo Chamado — Voz Ativa</title></Head>
      <Container
        maxW="md"
        pt="calc(env(safe-area-inset-top, 0px) + 24px)"
        pb="calc(env(safe-area-inset-bottom, 0px) + 112px)"
      >
        <VStack spacing={5} align="stretch">
          <Box>
            <HStack justify="space-between" align="center" minH="32px">
              <Text fontSize="sm" color="gray.600" fontWeight="semibold">
                {step === 'sucesso' ? (pendente ? 'Chamado salvo' : 'Chamado enviado') : `Passo ${currentStepIndex + 1} de ${steps.length}`}
              </Text>
              {step !== 'sucesso' && (
                <IconButton
                  aria-label="Cancelar chamado"
                  icon={<X size={18} strokeWidth={2.4} />}
                  size="sm"
                  variant="ghost"
                  color="gray.500"
                  minW="40px"
                  minH="40px"
                  borderRadius="full"
                  _hover={{ bg: 'gray.100', color: 'gray.700' }}
                  onClick={handleCancelar}
                />
              )}
            </HStack>
            <Heading as="h1" size="lg" mt={1}>
              {step === 'sucesso' ? (pendente ? 'Salvo no aparelho' : 'Protocolo gerado') : steps[currentStepIndex]?.titulo ?? 'Novo chamado'}
            </Heading>
            {step !== 'sucesso' && (
              <Text fontSize="sm" color="gray.600" mt={1}>
                {steps[currentStepIndex]?.subtitulo}
              </Text>
            )}
            {/* Stepper segmentado: um trilho por passo torna o avanço legível de relance */}
            <HStack
              spacing={1.5}
              mt={4}
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progressValue)}
              aria-label={`Progresso: passo ${step === 'sucesso' ? steps.length : currentStepIndex + 1} de ${steps.length}`}
            >
              {steps.map((item, index) => {
                const done = step === 'sucesso' || index < currentStepIndex
                const current = index === currentStepIndex && step !== 'sucesso'
                return (
                  <Box
                    key={item.key}
                    flex={1}
                    h="6px"
                    borderRadius="full"
                    bg={done || current ? 'brand.500' : 'gray.200'}
                    opacity={current ? 0.9 : 1}
                    transition="background-color 0.25s ease-out"
                  />
                )
              })}
            </HStack>
          </Box>
          {stepError && <InfoBanner variante="warning" titulo={stepError} />}
          {step === 'foto' && <NovoChamadoStepFoto previewParaUsar={previewParaUsar} cameraSupported={supported} cameraError={cameraError} videoRef={videoRef} fileInputRef={fileInputRef} onCapturePhoto={camera.capturePhoto} onTrocarFoto={handleTrocarFoto} onFallbackChange={handleFallbackChange} />}
          {step === 'categoria' && <NovoChamadoStepCategoria categorias={categorias} categoriasError={categoriasError} loadingAuth={loadingAuth} loadingCategorias={loadingCategorias} categoriaSelecionada={categoriaSelecionada} categoriaError={categoriaError} onSelecionarCategoria={(id) => { setCategoriaSelecionada(id); setCategoriaError(null); setStep('detalhes') }} />}
          {step === 'detalhes' && <NovoChamadoStepDetalhes register={register} errors={errors} geoLoading={geo.loading} geoLat={geo.lat} geoLng={geo.lng} geoRefetch={geo.refetch} forceAddressFallback={forceAddressFallback} resolvedCoords={resolvedCoords} geocoding={geocoding} onAddressSearch={async (addr) => { if (!addr.trim()) { setResolvedCoords(null); return }; setGeocoding(true); const coords = await geocodeAddress(addr, { nome: municipio?.nome ?? '', estado: municipio?.estado ?? 'PR' }); if (coords) { setResolvedCoords(coords); setStepError(null) } else setStepError('Não conseguimos localizar o endereço. Verifique e tente novamente.'); setGeocoding(false) }} onSetForceAddressFallback={setForceAddressFallback} onResetToGps={() => { setForceAddressFallback(false); setResolvedCoords(null); setValue('endereco', '') }} />}
          {step === 'confirmar' && <NovoChamadoStepConfirmar previewParaUsar={previewParaUsar} categoriaAtual={categoriaAtual} latParaUsar={latParaUsar} lngParaUsar={lngParaUsar} submitting={submitting} uploading={uploading} uploadError={uploadError} watch={watch} handleSubmit={handleSubmit} onSubmit={onSubmit} />}
          {step === 'sucesso' && (protocoloGerado || pendente) && <NovoChamadoStepSucesso protocoloGerado={protocoloGerado} onCopyProtocolo={() => void handleCopyProtocolo()} pendente={pendente} />}
          {step !== 'sucesso' && (
            <HStack spacing={3} pt={2}>
              {step !== 'foto' && (
                <Button
                  onClick={goBack}
                  variant="ghost"
                  size="lg"
                  px={4}
                  leftIcon={<ArrowLeft size={18} strokeWidth={2.2} />}
                >
                  Voltar
                </Button>
              )}
              {step !== 'confirmar' && (
                <Button
                  onClick={() => void goNext()}
                  colorScheme="brand"
                  size="lg"
                  flex={1}
                  rightIcon={<ArrowRight size={18} strokeWidth={2.2} />}
                  isDisabled={step === 'foto' && !fotoParaUsar}
                >
                  Avançar
                </Button>
              )}
            </HStack>
          )}
        </VStack>
        <AlertDialog isOpen={cancelDialog.isOpen} leastDestructiveRef={cancelRef} onClose={cancelDialog.onClose}>
          <AlertDialogOverlay>
            <AlertDialogContent>
              <AlertDialogHeader fontSize="lg" fontWeight="bold">Descartar chamado?</AlertDialogHeader>
              <AlertDialogBody>Você perderá a foto e os dados já preenchidos. Deseja sair mesmo assim?</AlertDialogBody>
              <AlertDialogFooter>
                <Button ref={cancelRef} onClick={cancelDialog.onClose}>Continuar editando</Button>
                <Button colorScheme="red" onClick={confirmarDescarte} ml={3}>Descartar</Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialogOverlay>
        </AlertDialog>
      </Container>
    </>
  )
}
