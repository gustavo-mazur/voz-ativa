import Head from 'next/head'
import { useRouter } from 'next/router'
import { useEffect } from 'react'
import {
  Badge,
  Box,
  Button,
  Container,
  Flex,
  Grid,
  GridItem,
  Heading,
  HStack,
  Image,
  Skeleton,
  Text,
  VStack,
  useDisclosure,
} from '@chakra-ui/react'
import { ArrowRight, Building2, Camera, Clock, MapPin, User, Users } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import dynamic from 'next/dynamic'
import { supabase } from '@/lib/supabase'
import { calcularTempoAberto } from '@/utils/date'
import { parseCoordenadasPostgis } from '@/utils/admin'
import { AdminLayout } from '@/components/AdminLayout'
import { ModalMudarStatus } from '@/components/ModalMudarStatus'
import { BadgeUrgencia } from '@/components/BadgeUrgencia'
import { Panel } from '@/components/ui/Panel'
import { ScoreBar } from '@/components/ui/ScoreBar'
import { StatusChip } from '@/components/ui/StatusChip'
import type { StatusChamado } from '@/hooks/useIncidentes'

type UrgenciaIncidente = 'NORMAL' | 'ATENCAO' | 'CRITICO'

type ChamadoIncidente = {
  id: string
  protocolo: string
  criado_em: string
  descricao: string | null
  foto_url: string | null
  localizacao: unknown
  endereco: string | null
  status: StatusChamado
  usuarios: { nickname: string | null } | null
}

type HistoricoIncidente = {
  id: string
  criado_em: string
  status_antes: StatusChamado
  status_depois: StatusChamado
  nota: string | null
}

type Incidente = {
  id: string
  status: StatusChamado
  urgencia: UrgenciaIncidente
  score_urgencia: number
  criado_em: string
  secretaria: string | null
  categorias: { nome: string; icone: string } | null
  chamados: ChamadoIncidente[] | null
  historico_incidentes: HistoricoIncidente[] | null
}

// Dynamic import for Map to prevent SSR issues with Leaflet
const MapWithNoSSR = dynamic(() => import('@/components/Map'), {
  ssr: false,
  loading: () => <Skeleton height="300px" borderRadius="lg" />,
})

export default function IncidenteDetail() {
  const router = useRouter()
  const { id } = router.query
  const { isOpen, onOpen, onClose } = useDisclosure()
  const queryClient = useQueryClient()

  const { data: incidente, isLoading } = useQuery({
    queryKey: ['incidente', id],
    queryFn: async () => {
      if (!id || typeof id !== 'string') return null

      const { data, error } = await supabase
        .from('incidentes')
        .select(`
          *,
          categorias(nome, icone),
          chamados(
            id, protocolo, criado_em, descricao, foto_url, localizacao, endereco, status,
            usuarios(nickname)
          ),
          historico_incidentes(
            id, criado_em, status_antes, status_depois, nota
          )
        `)
        .eq('id', id)
        .single()

      if (error) throw error

      const incidenteData = data as Incidente

      // Sort historico by data decrescente
      incidenteData.historico_incidentes?.sort(
        (a, b) => new Date(b.criado_em).getTime() - new Date(a.criado_em).getTime()
      )

      return incidenteData
    },
    enabled: !!id,
  })

  // Realtime subscription (C-08)
  useEffect(() => {
    if (!id || typeof id !== 'string') return

    const channel = supabase
      .channel(`incidente-detail-${id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'incidentes',
          filter: `id=eq.${id}`,
        },
        () => {
          void queryClient.invalidateQueries({ queryKey: ['incidente', id] })
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [id, queryClient])

  if (isLoading) {
    return (
      <AdminLayout title="Detalhe do Incidente" onBack={() => router.back()}>
        <Container maxW="container.lg" py={8}>
          <VStack spacing={5} align="stretch">
            <Skeleton height="140px" borderRadius="xl" />
            <Skeleton height="300px" borderRadius="xl" />
            <Skeleton height="200px" borderRadius="xl" />
          </VStack>
        </Container>
      </AdminLayout>
    )
  }

  if (!incidente) {
    return (
      <AdminLayout title="Detalhe do Incidente" onBack={() => router.back()}>
        <Container maxW="container.lg" py={8}>
          <Text>Incidente não encontrado.</Text>
          <Button mt={4} onClick={() => router.back()}>Voltar</Button>
        </Container>
      </AdminLayout>
    )
  }

  const statusAtual = incidente.status as StatusChamado
  const chamados = incidente.chamados ?? []
  const chamadosComFoto = chamados.filter(
    (chamado): chamado is ChamadoIncidente & { foto_url: string } => Boolean(chamado.foto_url),
  )
  const historico = incidente.historico_incidentes ?? []
  const markers = chamados
    .map((chamado) => {
      const coordenadas = parseCoordenadasPostgis(chamado.localizacao)
      if (!coordenadas) return null

      return {
        ...coordenadas,
        label: chamado.protocolo,
      }
    })
    .filter((marker): marker is { lat: number; lng: number; label: string } => marker !== null)
  const mapCenter = markers[0]
    ? [markers[0].lat, markers[0].lng]
    : [-24.8621, -54.3312]

  return (
    <>
      <Head>
        <title>Detalhe do Incidente — Voz Ativa</title>
      </Head>

      <AdminLayout
        title="Detalhe do Incidente"
        onBack={() => router.back()}
        actions={
          statusAtual !== 'RESOLVIDO' ? (
            <Button colorScheme="blue" size="sm" onClick={onOpen}>
              Alterar Status
            </Button>
          ) : null
        }
      >
        <Container maxW="container.lg" py={{ base: 6, md: 8 }}>
          <VStack spacing={5} align="stretch">
            {/* Cabeçalho do incidente */}
            <Box
              bg="white"
              borderWidth="1px"
              borderColor="gray.200"
              borderRadius="xl"
              shadow="card"
              p={{ base: 5, md: 6 }}
            >
              <Flex
                direction={{ base: 'column', md: 'row' }}
                justify="space-between"
                gap={4}
              >
                <HStack spacing={4} align="flex-start">
                  <Flex
                    w="52px"
                    h="52px"
                    flexShrink={0}
                    borderRadius="xl"
                    bg="gray.50"
                    borderWidth="1px"
                    borderColor="gray.100"
                    align="center"
                    justify="center"
                    fontSize="2xl"
                  >
                    {incidente.categorias?.icone}
                  </Flex>
                  <Box>
                    <HStack spacing={2} mb={1.5} flexWrap="wrap">
                      <BadgeUrgencia
                        urgencia={incidente.urgencia}
                        score={incidente.score_urgencia}
                      />
                      <StatusChip status={statusAtual} />
                    </HStack>
                    <Heading as="h1" size="lg" color="gray.900">
                      {incidente.categorias?.nome}
                    </Heading>
                  </Box>
                </HStack>
                <Box>
                  <Text
                    fontSize="2xs"
                    fontWeight={700}
                    textTransform="uppercase"
                    letterSpacing="0.08em"
                    color="gray.400"
                    textAlign={{ base: 'left', md: 'right' }}
                    mb={1}
                  >
                    Score de urgência
                  </Text>
                  <ScoreBar score={incidente.score_urgencia} urgencia={incidente.urgencia} />
                </Box>
              </Flex>

              <Flex
                mt={5}
                pt={4}
                borderTopWidth="1px"
                borderTopColor="gray.100"
                gap={{ base: 3, md: 6 }}
                wrap="wrap"
                color="gray.600"
                fontSize="sm"
              >
                <HStack spacing={1.5}>
                  <Clock size={14} strokeWidth={2} />
                  <Text>
                    Aberto{' '}
                    <Text as="span" fontWeight={600} color="gray.800">
                      {calcularTempoAberto(incidente.criado_em)}
                    </Text>
                  </Text>
                </HStack>
                <HStack spacing={1.5}>
                  <Users size={14} strokeWidth={2} />
                  <Text>
                    <Text as="span" fontWeight={600} color="gray.800">
                      {chamados.length}
                    </Text>{' '}
                    {chamados.length === 1 ? 'reporte' : 'reportes'}
                  </Text>
                </HStack>
                <HStack spacing={1.5}>
                  <Building2 size={14} strokeWidth={2} />
                  {incidente.secretaria ? (
                    <Text fontWeight={600} color="gray.800">
                      {incidente.secretaria}
                    </Text>
                  ) : (
                    <Badge bg="amber.50" color="amber.700" fontSize="2xs">
                      Sem atribuição
                    </Badge>
                  )}
                </HStack>
              </Flex>
            </Box>

            {/* Mapa */}
            <Panel title="Localização aproximada">
              <HStack spacing={1.5} color="gray.600" mb={4}>
                <MapPin size={14} strokeWidth={2} />
                <Text fontSize="sm">
                  {chamados[0]?.endereco || 'Endereço não disponível'}
                </Text>
              </HStack>
              <Box height="300px" borderRadius="lg" overflow="hidden" borderWidth="1px" borderColor="gray.100">
                <MapWithNoSSR
                  center={mapCenter as [number, number]}
                  markers={markers}
                />
              </Box>
            </Panel>

            {/* Fotos */}
            <Panel title={`Fotos dos reportes — ${chamadosComFoto.length}`}>
              {chamadosComFoto.length === 0 ? (
                <HStack spacing={2} color="gray.400" justify="center" py={6}>
                  <Camera size={16} />
                  <Text fontSize="sm">Nenhuma foto enviada pelos cidadãos</Text>
                </HStack>
              ) : (
                <Grid templateColumns="repeat(auto-fill, minmax(150px, 1fr))" gap={3}>
                  {chamadosComFoto.map((c) => (
                    <GridItem key={c.id}>
                      <Image
                        src={c.foto_url}
                        alt={`Foto do chamado ${c.protocolo}`}
                        borderRadius="lg"
                        borderWidth="1px"
                        borderColor="gray.100"
                        objectFit="cover"
                        w="100%"
                        h="150px"
                        cursor="pointer"
                        transition="transform 0.15s ease, box-shadow 0.15s ease"
                        _hover={{ transform: 'scale(1.02)', shadow: 'cardHover' }}
                        onClick={() => window.open(c.foto_url, '_blank')}
                        loading="lazy"
                      />
                    </GridItem>
                  ))}
                </Grid>
              )}
            </Panel>

            {/* Lista de Chamados */}
            <Panel title={`Chamados agrupados — ${chamados.length}`}>
              <VStack align="stretch" spacing={3}>
                {chamados.map((chamado) => (
                  <Box
                    key={chamado.id}
                    p={4}
                    borderWidth="1px"
                    borderColor="gray.100"
                    borderRadius="lg"
                    transition="border-color 0.15s"
                    _hover={{ borderColor: 'gray.200' }}
                  >
                    <Flex justify="space-between" align="center" mb={2} gap={2} wrap="wrap">
                      <Text
                        fontFamily="mono"
                        fontSize="xs"
                        fontWeight={700}
                        color="brand.600"
                        bg="brand.50"
                        px={2}
                        py={0.5}
                        borderRadius="md"
                      >
                        {chamado.protocolo}
                      </Text>
                      <Text fontSize="xs" fontFamily="mono" color="gray.400">
                        {new Date(chamado.criado_em).toLocaleDateString('pt-BR')}
                      </Text>
                    </Flex>
                    {chamado.descricao && (
                      <Text fontSize="sm" color="gray.700" mb={2}>
                        {chamado.descricao}
                      </Text>
                    )}
                    <HStack spacing={1} color="gray.500">
                      <User size={12} strokeWidth={2} />
                      <Text fontSize="xs">
                        Reportado por{' '}
                        <Text as="span" fontWeight={600} color="gray.600">
                          {chamado.usuarios?.nickname ?? 'cidadão anônimo'}
                        </Text>
                      </Text>
                    </HStack>
                  </Box>
                ))}
              </VStack>
            </Panel>

            {/* Histórico */}
            <Panel title="Histórico de atualizações">
              {historico.length === 0 ? (
                <Text fontSize="sm" color="gray.400" textAlign="center" py={4}>
                  Nenhum registro no histórico.
                </Text>
              ) : (
                <VStack align="stretch" spacing={0}>
                  {historico.map((hist, i) => (
                    <Flex key={hist.id} gap={3}>
                      {/* Trilha da timeline */}
                      <Flex direction="column" align="center" pt={1}>
                        <Box
                          w="10px"
                          h="10px"
                          borderRadius="full"
                          bg="brand.500"
                          boxShadow="0 0 0 3px rgba(26, 86, 219, 0.15)"
                          flexShrink={0}
                        />
                        {i < historico.length - 1 && (
                          <Box w="2px" flex={1} bg="gray.100" my={1} />
                        )}
                      </Flex>
                      <Box pb={i < historico.length - 1 ? 5 : 0} flex={1}>
                        <HStack spacing={2} flexWrap="wrap">
                          <StatusChip status={hist.status_antes} size="sm" />
                          <Box color="gray.400">
                            <ArrowRight size={12} />
                          </Box>
                          <StatusChip status={hist.status_depois} size="sm" />
                        </HStack>
                        {hist.nota && (
                          <Text
                            fontSize="sm"
                            color="gray.600"
                            mt={2}
                            px={3}
                            py={2}
                            bg="gray.50"
                            borderRadius="md"
                            fontStyle="italic"
                          >
                            &ldquo;{hist.nota}&rdquo;
                          </Text>
                        )}
                        <Text fontSize="2xs" fontFamily="mono" color="gray.400" mt={1.5}>
                          {new Date(hist.criado_em).toLocaleString('pt-BR')}
                        </Text>
                      </Box>
                    </Flex>
                  ))}
                </VStack>
              )}
            </Panel>
          </VStack>
        </Container>
      </AdminLayout>

      <ModalMudarStatus
        isOpen={isOpen}
        onClose={onClose}
        incidenteId={id as string}
        statusAtual={statusAtual}
        secretariaAtual={incidente.secretaria}
      />
    </>
  )
}
