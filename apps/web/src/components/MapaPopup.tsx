import NextLink from 'next/link'
import { Box, Button, HStack, Image, Text, VStack } from '@chakra-ui/react'
import { Popup as PopupOrig } from 'react-leaflet'
import { MapPin } from 'lucide-react'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const Popup = PopupOrig as any
import { useAuthStore } from '@/stores/authStore'
import { useMunicipioConfig } from '@/hooks/useMunicipioConfig'
import { StatusChip } from '@/components/ui/StatusChip'

export interface ChamadoMapaData {
  id: string
  protocolo?: string
  status: 'ABERTO' | 'EM_ANALISE' | 'EM_EXECUCAO' | 'RESOLVIDO'
  categoriaNome: string
  categoriaIcone: string
  lat: number
  lng: number
  fotoUrl?: string
  endereco?: string
  criadoEm: string
  resolvidoEm?: string
  usuarioId?: string
}

interface MapaPopupProps {
  chamado: ChamadoMapaData
}

export function calcularDiferencaDias(dataInicio: string, dataFim: string = new Date().toISOString()) {
  const t1 = new Date(dataInicio).getTime()
  const t2 = new Date(dataFim).getTime()
  const diff = Math.max(1, Math.ceil(Math.abs(t2 - t1) / (1000 * 60 * 60 * 24)))
  return diff === 1 ? '1 dia' : `${diff} dias`
}

export function MapaPopup({ chamado }: MapaPopupProps) {
  const perfil = useAuthStore((s) => s.perfil)
  const municipio = useMunicipioConfig()
  const isResolvido = chamado.status === 'RESOLVIDO'
  const isDono = !!(perfil && chamado.usuarioId && chamado.usuarioId === perfil.id)
  const tempoResolvido = chamado.resolvidoEm ? calcularDiferencaDias(chamado.criadoEm, chamado.resolvidoEm) : ''
  const tempoAberto = calcularDiferencaDias(chamado.criadoEm)
  const localNome = `${municipio?.nome ?? ''}${municipio?.estado ? `, ${municipio.estado}` : ''}`

  return (
    // autoPanPaddingTopLeft compensa o trilho de filtros flutuante (~130px)
    // para o popup nunca abrir escondido atrás dele
    <Popup minWidth={240} closeButton={true} autoPanPaddingTopLeft={[16, 140]} autoPanPaddingBottomRight={[16, 16]}>
      <VStack align="stretch" spacing={2} p={1}>
        {/* CASO 1: RESOLVIDO (PÚBLICO) */}
        {isResolvido && (
          <>
            {chamado.fotoUrl && (
              <Box borderRadius="md" overflow="hidden" maxH="120px">
                <Image
                  src={chamado.fotoUrl}
                  alt="Resolução"
                  objectFit="cover"
                  w="100%"
                  h="120px"
                  loading="lazy"
                />
              </Box>
            )}
            <Text fontWeight="bold" fontSize="sm">
              {chamado.categoriaIcone} {chamado.categoriaNome}
            </Text>
            {chamado.endereco && (
              <HStack spacing={1} fontSize="xs" color="gray.600">
                <MapPin size={12} strokeWidth={2.2} />
                <Text>{chamado.endereco}</Text>
              </HStack>
            )}
            <HStack spacing={2} align="center">
              <StatusChip status="RESOLVIDO" size="sm" />
              <Text fontSize="xs" color="gray.600">
                Resolvido em {tempoResolvido}
              </Text>
            </HStack>
            {chamado.protocolo && (
              <Button
                as={NextLink}
                href={`/chamado/${chamado.protocolo}`}
                size="xs"
                colorScheme="brand"
                variant="outline"
                mt={1}
                sx={{ '--va-popup-button-color': 'var(--chakra-colors-brand-500)' }}
              >
                Ver protocolo {chamado.protocolo} →
              </Button>
            )}
          </>
        )}

        {/* CASO 2: ABERTO/OUTRO STATUS (DESLOGADO OU DE TERCEIROS) */}
        {!isResolvido && !isDono && (
          <>
            <Text fontWeight="bold" fontSize="sm">
              {chamado.categoriaIcone} {chamado.categoriaNome}
            </Text>
            <HStack spacing={1} fontSize="xs" color="gray.600">
              <MapPin size={12} strokeWidth={2.2} />
              <Text>{localNome}</Text>
            </HStack>
            <HStack spacing={2} align="center">
              <StatusChip status={chamado.status} size="sm" />
              <Text fontSize="xs" color="gray.600">
                Aguardando resolução
              </Text>
            </HStack>
            {!perfil && (
              <Button
                as={NextLink}
                href="/login"
                size="xs"
                colorScheme="brand"
                mt={1}
                sx={{ '--va-popup-button-color': 'var(--chakra-colors-white)' }}
              >
                Entrar para ver detalhes
              </Button>
            )}
            <Button
              as={NextLink}
              href={`/novo-chamado?lat=${chamado.lat}&lng=${chamado.lng}`}
              size="xs"
              colorScheme="gray"
              variant="ghost"
              sx={{ '--va-popup-button-color': 'var(--chakra-colors-brand-500)' }}
            >
              Reportar outro problema aqui →
            </Button>
          </>
        )}

        {/* CASO 3: ABERTO/OUTRO STATUS (AUTOR DO CHAMADO) */}
        {!isResolvido && isDono && (
          <>
            <Text fontWeight="bold" fontSize="sm">
              {chamado.categoriaIcone} {chamado.categoriaNome}
            </Text>
            {chamado.endereco && (
              <HStack spacing={1} fontSize="xs" color="gray.600">
                <MapPin size={12} strokeWidth={2.2} />
                <Text>{chamado.endereco}</Text>
              </HStack>
            )}
            <HStack spacing={2} align="center">
              <StatusChip status={chamado.status} size="sm" />
              <Text fontSize="xs" color="gray.600">
                Aguardando resolução · há {tempoAberto}
              </Text>
            </HStack>
            {chamado.protocolo && (
              <Button
                as={NextLink}
                href={`/chamado/${chamado.protocolo}`}
                size="xs"
                colorScheme="brand"
                mt={1}
                sx={{ '--va-popup-button-color': 'var(--chakra-colors-white)' }}
              >
                Ver meu chamado →
              </Button>
            )}
          </>
        )}
      </VStack>
    </Popup>
  )
}
