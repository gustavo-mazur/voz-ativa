import React from 'react'
import {
  Box,
  Button,
  FormControl,
  FormErrorMessage,
  FormLabel,
  HStack,
  Input,
  Skeleton,
  Spinner,
  Text,
  Textarea,
  VStack,
} from '@chakra-ui/react'
import { LocateFixed, MapPin } from 'lucide-react'
import type { UseFormRegister, FieldErrors } from 'react-hook-form'
import type { NovoChamadoFormData } from '@/lib/chamado'
import { InfoBanner } from '@/components/ui/InfoBanner'
import dynamic from 'next/dynamic'

const MiniMap = dynamic(() => import('@/components/MiniMapPreview'), { ssr: false })

/** Moldura padrão dos mini-mapas + selo elevado com a origem da localização. */
function MapaComSelo({ lat, lng, selo }: { lat: number; lng: number; selo: string }) {
  return (
    <Box position="relative" h="160px" borderRadius="lg" overflow="hidden" borderWidth="1px" borderColor="gray.200">
      <MiniMap lat={lat} lng={lng} />
      <HStack
        position="absolute"
        top={2}
        left={2}
        zIndex={1000}
        spacing={1.5}
        bg="white"
        boxShadow="md"
        borderRadius="full"
        px={2.5}
        py={1}
        pointerEvents="none"
      >
        <Box color="green.600" display="inline-flex">
          <LocateFixed size={13} strokeWidth={2.4} aria-hidden />
        </Box>
        <Text fontSize="xs" fontWeight={600} color="green.700" whiteSpace="nowrap">
          {selo}
        </Text>
      </HStack>
    </Box>
  )
}

export interface NovoChamadoStepDetalhesProps {
  register: UseFormRegister<NovoChamadoFormData>
  errors: FieldErrors<NovoChamadoFormData>
  geoLoading: boolean
  geoLat: number | null
  geoLng: number | null
  geoRefetch: () => void
  forceAddressFallback: boolean
  resolvedCoords: { lat: number; lng: number } | null
  geocoding: boolean
  onAddressSearch: (addr: string) => void
  onSetForceAddressFallback: (value: boolean) => void
  onResetToGps: () => void
}

export function NovoChamadoStepDetalhes({
  register,
  errors,
  geoLoading,
  geoLat,
  geoLng,
  geoRefetch,
  forceAddressFallback,
  resolvedCoords,
  geocoding,
  onAddressSearch,
  onSetForceAddressFallback,
  onResetToGps,
}: NovoChamadoStepDetalhesProps) {
  return (
    <VStack spacing={5} align="stretch">
      <FormControl isInvalid={!!errors.titulo} isRequired>
        <FormLabel htmlFor="titulo">Título</FormLabel>
        <Input
          id="titulo"
          placeholder="Ex: Buraco na calçada da Rua das Flores"
          maxLength={80}
          {...register('titulo')}
        />
        <FormErrorMessage>{errors.titulo?.message}</FormErrorMessage>
      </FormControl>

      <FormControl isInvalid={!!errors.descricao}>
        <FormLabel htmlFor="descricao">Descrição (opcional)</FormLabel>
        <Textarea
          id="descricao"
          placeholder="Descreva o problema com mais detalhes…"
          maxLength={500}
          rows={3}
          {...register('descricao')}
        />
        <FormErrorMessage>{errors.descricao?.message}</FormErrorMessage>
      </FormControl>

      {/* Localização: cartão branco no vocabulário do DS, um estado por vez */}
      <Box bg="white" p={4} borderRadius="card" borderWidth="1px" borderColor="gray.200" shadow="sm">
        <HStack spacing={2} mb={3}>
          <Box color="brand.500" display="inline-flex">
            <MapPin size={18} strokeWidth={2.2} aria-hidden />
          </Box>
          <Text fontWeight={600} color="gray.800">
            Localização
          </Text>
        </HStack>

        {geoLoading ? (
          <VStack align="stretch" spacing={3}>
            <Skeleton height="160px" borderRadius="lg" startColor="gray.100" endColor="gray.200" />
            <HStack color="gray.600" fontSize="sm" spacing={3}>
              <Spinner size="sm" color="brand.500" />
              <Text fontWeight="medium">Obtendo sua localização atual…</Text>
            </HStack>
          </VStack>
        ) : geoLat && geoLng && !forceAddressFallback ? (
          <VStack align="stretch" spacing={2}>
            <MapaComSelo lat={geoLat} lng={geoLng} selo="Via GPS" />
            <Button
              size="sm"
              variant="ghost"
              alignSelf="flex-end"
              onClick={() => onSetForceAddressFallback(true)}
            >
              Usar outro endereço
            </Button>
          </VStack>
        ) : (
          <VStack align="stretch" spacing={3}>
            <InfoBanner
              variante="warning"
              titulo={geoLat && geoLng ? 'Busca por endereço' : 'GPS indisponível'}
              descricao={
                geoLat && geoLng
                  ? 'Digite o endereço do problema abaixo.'
                  : 'Não conseguimos usar sua localização. Digite o endereço do problema abaixo.'
              }
            />

            <FormControl isRequired isInvalid={!!errors.endereco}>
              <FormLabel htmlFor="endereco">Endereço aproximado</FormLabel>
              <Input
                id="endereco"
                placeholder="Ex: Av. Brasil, 1200 - Centro"
                {...register('endereco')}
                onBlur={(e) => {
                  register('endereco').onBlur(e)
                  onAddressSearch(e.target.value)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    onAddressSearch((e.target as HTMLInputElement).value)
                  }
                }}
                isDisabled={geocoding}
              />
              {geocoding && (
                <HStack spacing={2} mt={2} color="gray.600" fontSize="sm">
                  <Spinner size="xs" color="brand.500" />
                  <Text>Localizando endereço…</Text>
                </HStack>
              )}
              <FormErrorMessage>{errors.endereco?.message}</FormErrorMessage>
            </FormControl>

            {resolvedCoords && (
              <MapaComSelo lat={resolvedCoords.lat} lng={resolvedCoords.lng} selo="Endereço localizado" />
            )}

            <Button
              size="sm"
              variant="outline"
              leftIcon={<LocateFixed size={16} strokeWidth={2.2} />}
              onClick={geoRefetch}
              isLoading={geoLoading}
            >
              Tentar GPS novamente
            </Button>

            {geoLat && geoLng && (
              <Button size="sm" variant="ghost" onClick={onResetToGps}>
                Voltar para localização automática
              </Button>
            )}
          </VStack>
        )}
      </Box>
    </VStack>
  )
}
