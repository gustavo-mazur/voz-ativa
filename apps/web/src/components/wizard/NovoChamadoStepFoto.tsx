import React from 'react'
import { Box, Button, Flex, Image, VStack } from '@chakra-ui/react'
import { Camera, ImageUp, RefreshCcw } from 'lucide-react'
import { InfoBanner } from '@/components/ui/InfoBanner'

export interface NovoChamadoStepFotoProps {
  previewParaUsar: string | null
  cameraSupported: boolean
  cameraError: string | null
  videoRef: React.RefObject<HTMLVideoElement>
  fileInputRef: React.RefObject<HTMLInputElement>
  onCapturePhoto: () => void
  onTrocarFoto: () => void
  onFallbackChange: (e: React.ChangeEvent<HTMLInputElement>) => void
}

export function NovoChamadoStepFoto({
  previewParaUsar,
  cameraSupported,
  cameraError,
  videoRef,
  fileInputRef,
  onCapturePhoto,
  onTrocarFoto,
  onFallbackChange,
}: NovoChamadoStepFotoProps) {
  return (
    <VStack spacing={4} align="stretch">
      {previewParaUsar ? (
        <VStack spacing={3} align="stretch">
          <Box borderRadius="card" overflow="hidden" borderWidth="1px" borderColor="gray.200">
            <Image
              src={previewParaUsar}
              alt="Foto do problema selecionada"
              width="100%"
              sx={{ aspectRatio: '4 / 3' }}
              objectFit="cover"
            />
          </Box>
          <Button
            variant="outline"
            size="md"
            width="full"
            leftIcon={<RefreshCcw size={18} strokeWidth={2.2} />}
            onClick={onTrocarFoto}
          >
            Trocar foto
          </Button>
        </VStack>
      ) : (
        <VStack spacing={3} align="stretch">
          {cameraSupported && !cameraError ? (
            <>
              {/* Viewfinder: a câmera é o palco; o obturador vive sobre ela como num app de câmera */}
              <Box
                position="relative"
                borderRadius="card"
                overflow="hidden"
                bg="gray.900"
                sx={{ aspectRatio: '3 / 4' }}
              >
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <Flex
                  position="absolute"
                  left={0}
                  right={0}
                  bottom={0}
                  pb={5}
                  pt={10}
                  justify="center"
                  bgGradient="linear(to-t, blackAlpha.600, transparent)"
                  pointerEvents="none"
                >
                  <Box
                    as="button"
                    type="button"
                    aria-label="Tirar foto"
                    onClick={onCapturePhoto}
                    disabled={!videoRef.current?.srcObject}
                    pointerEvents="auto"
                    w="64px"
                    h="64px"
                    borderRadius="full"
                    bg="white"
                    borderWidth="4px"
                    borderColor="whiteAlpha.600"
                    boxShadow="lg"
                    transition="transform 0.15s ease-out"
                    _hover={{ transform: 'scale(1.05)' }}
                    _active={{ transform: 'scale(0.92)' }}
                    _focusVisible={{ boxShadow: '0 0 0 4px rgba(26, 86, 219, 0.5)' }}
                    _disabled={{ opacity: 0.5, cursor: 'not-allowed', transform: 'none' }}
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                  >
                    <Camera size={26} strokeWidth={2.2} color="#1F2937" aria-hidden />
                  </Box>
                </Flex>
              </Box>
            </>
          ) : (
            /* Sem câmera (ou câmera com erro): área de upload com affordance clara de toque */
            <>
            {cameraError && (
              <InfoBanner
                variante="warning"
                titulo={cameraError}
                descricao="Você ainda pode enviar uma foto da galeria."
              />
            )}
            <Flex
              as="button"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              direction="column"
              align="center"
              justify="center"
              gap={2}
              py={10}
              borderRadius="card"
              borderWidth="2px"
              borderStyle="dashed"
              borderColor="gray.300"
              bg="gray.50"
              color="gray.600"
              transition="all 0.2s"
              _hover={{ borderColor: 'brand.400', bg: 'brand.50', color: 'brand.700' }}
              _focusVisible={{ boxShadow: '0 0 0 4px rgba(26, 86, 219, 0.18)', borderColor: 'brand.500' }}
            >
              <Camera size={28} strokeWidth={2} aria-hidden />
              <Box fontSize="sm" fontWeight={600}>
                Toque para adicionar uma foto
              </Box>
            </Flex>
            </>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={onFallbackChange}
          />
          <Button
            onClick={() => fileInputRef.current?.click()}
            width="full"
            variant="outline"
            size="md"
            leftIcon={<ImageUp size={18} strokeWidth={2.2} />}
          >
            Escolher da galeria
          </Button>
        </VStack>
      )}
    </VStack>
  )
}
