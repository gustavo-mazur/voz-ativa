import Head from 'next/head'
import NextLink from 'next/link'
import { useRouter } from 'next/router'
import { useCallback, useEffect, useState } from 'react'
import NextImage from 'next/image'
import {
  Box,
  Button,
  Center,
  Container,
  Divider,
  Heading,
  HStack,
  Skeleton,
  Text,
  useToast,
  VStack,
} from '@chakra-ui/react'
import { MessageCircle } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import {
  isStatusChamado,
  type CategoriaResumo,
  type StatusChamado,
} from '@/lib/chamados'
import { getQueryParam, isRecord } from '@/lib/guards'
import { useAuthStore } from '@/stores/authStore'
import { CelebracaoOverlay } from '@/components/CelebracaoOverlay'
import { TimelineStatus } from '@/components/TimelineStatus'
import { ProfileIconLink } from '@/components/ProfileIconLink'
import { AppHeader } from '@/components/ui/AppHeader'
import { InfoBanner } from '@/components/ui/InfoBanner'
import { StatusChip } from '@/components/ui/StatusChip'

// ── Tipos estritos da página ──────────────────────────────────────
interface ChamadoDetalhe {
  id: string
  protocolo: string
  titulo: string
  descricao: string | null
  foto_url: string
  endereco: string | null
  status: StatusChamado
  criado_em: string
  categorias: CategoriaResumo | null
}

interface ChamadoComprovanteRow {
  id: string
  protocolo: string
  titulo: string
  descricao: string | null
  foto_url: string
  endereco: string | null
  status: StatusChamado
  criado_em: string
  categoria_nome: string | null
  categoria_icone: string | null
}

function isChamadoComprovanteRow(
  value: unknown,
): value is ChamadoComprovanteRow {
  if (!isRecord(value)) return false
  return (
    typeof value['id'] === 'string' &&
    typeof value['protocolo'] === 'string' &&
    typeof value['titulo'] === 'string' &&
    typeof value['foto_url'] === 'string' &&
    (value['endereco'] === null || typeof value['endereco'] === 'string') &&
    isStatusChamado(value['status']) &&
    typeof value['criado_em'] === 'string' &&
    (value['descricao'] === null ||
      typeof value['descricao'] === 'string') &&
    (value['categoria_nome'] === null ||
      typeof value['categoria_nome'] === 'string') &&
    (value['categoria_icone'] === null ||
      typeof value['categoria_icone'] === 'string')
  )
}

function mapComprovanteRow(row: ChamadoComprovanteRow): ChamadoDetalhe {
  return {
    id: row.id,
    protocolo: row.protocolo,
    titulo: row.titulo,
    descricao: row.descricao,
    foto_url: row.foto_url,
    endereco: row.endereco,
    status: row.status,
    criado_em: row.criado_em,
    categorias:
      row.categoria_nome && row.categoria_icone
        ? { nome: row.categoria_nome, icone: row.categoria_icone }
        : null,
  }
}

export default function ChamadoDetalhePage() {
  const router = useRouter()
  const toast = useToast()
  const protocolo = getQueryParam(router.query['protocolo'])
  const perfil = useAuthStore((s) => s.perfil)

  const [chamado, setChamado] = useState<ChamadoDetalhe | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [isOwner, setIsOwner] = useState(false)
  const [showCelebration, setShowCelebration] = useState(false)

  // ── Busca inicial do chamado ──────────────────────────────────
  useEffect(() => {
    if (!protocolo) return

    const fetchChamado = async () => {
      setLoading(true)
      const { data, error } = await supabase
        .rpc('chamado_comprovante', { p_protocolo: protocolo })
        .single()

      if (error || !isChamadoComprovanteRow(data)) {
        setNotFound(true)
      } else {
        const mapped = mapComprovanteRow(data)
        setChamado(mapped)

        // Verifica autoria do chamado para exibir celebração
        if (perfil) {
          const { data: ownerData } = await supabase
            .from('chamados')
            .select('usuario_id')
            .eq('id', mapped.id)
            .maybeSingle()

          if (ownerData && isRecord(ownerData) && ownerData['usuario_id'] === perfil.id) {
            setIsOwner(true)
          }
        }
      }
      setLoading(false)
    }

    void fetchChamado()
  }, [protocolo, perfil])

  // ── Celebração: exibe overlay uma vez quando chamado RESOLVIDO ─
  useEffect(() => {
    if (
      !chamado ||
      chamado.status !== 'RESOLVIDO' ||
      !isOwner ||
      typeof window === 'undefined'
    ) {
      return
    }

    const key = `urbana:celebrado:${chamado.protocolo}`
    if (localStorage.getItem(key)) return

    setShowCelebration(true)
    localStorage.setItem(key, 'true')

    const timer = setTimeout(() => {
      setShowCelebration(false)
    }, 5000)

    return () => clearTimeout(timer)
  }, [chamado, isOwner])

  const closeCelebration = useCallback(() => {
    setShowCelebration(false)
  }, [])

  // ── Realtime: escuta mudanças de status ──────────────────────
  useEffect(() => {
    if (!chamado?.id) return

    const channel = supabase
      .channel(`chamado-${chamado.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'chamados',
          filter: `id=eq.${chamado.id}`,
        },
        (payload) => {
          // Valida apenas o campo status vindo do Realtime — não confia no payload inteiro
          const newStatus = payload.new?.['status']
          if (isStatusChamado(newStatus)) {
            setChamado((prev) => (prev ? { ...prev, status: newStatus } : prev))
          }
        },
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [chamado?.id])

  const copiarProtocolo = async () => {
    if (!protocolo) return
    await navigator.clipboard.writeText(protocolo)
    toast({ title: 'Protocolo copiado!', status: 'success', duration: 2000 })
  }

  // ── Render states ─────────────────────────────────────────────
  if (loading) {
    return (
      <>
        <AppHeader titulo="Chamado" voltarPara="/meus-chamados" />
        <Container maxW="md" pt={6}>
          <VStack spacing={6} align="stretch">
            <Skeleton height="40px" width="60%" alignSelf="center" />
            <Skeleton height="220px" borderRadius="card" />
            <Skeleton height="20px" width="80%" />
            <Skeleton height="20px" width="50%" />
          </VStack>
        </Container>
      </>
    )
  }

  if (notFound || !chamado) {
    return (
      <>
        <AppHeader titulo="Chamado" voltarPara="/" />
        <Center minH="60dvh">
          <VStack spacing={4}>
            <Heading as="h2" size="md">
              Chamado não encontrado
            </Heading>
            <Text color="gray.500">O protocolo informado não existe.</Text>
            <Button as={NextLink} href="/" colorScheme="brand">
              Voltar ao início
            </Button>
          </VStack>
        </Center>
      </>
    )
  }

  const categoria = chamado.categorias

  return (
    <>
      <Head>
        <title>{`${chamado.protocolo} — Voz Ativa`}</title>
        <meta
          name="description"
          content={`Acompanhe o chamado ${chamado.protocolo}`}
        />
      </Head>

      <AppHeader
        titulo="Chamado"
        voltarPara="/meus-chamados"
        acao={<ProfileIconLink />}
      />

      <Container maxW="md" pt={6} pb="calc(env(safe-area-inset-bottom, 0px) + 40px)">
        <VStack spacing={6} align="stretch">
          {/* Protocolo — Geist Mono */}
          <Box textAlign="center">
            <Text color="gray.500" fontSize="sm" fontWeight="bold" textTransform="uppercase">
              Protocolo
            </Text>
            <Heading
              as="h2"
              size="lg"
              letterSpacing="wider"
              color="gray.800"
              fontFamily="mono"
            >
              {chamado.protocolo}
            </Heading>
            <Button
              id="btn-copiar-protocolo"
              size="xs"
              variant="outline"
              colorScheme="brand"
              mt={2}
              onClick={() => void copiarProtocolo()}
            >
              Copiar protocolo
            </Button>
          </Box>

          {/* Foto + informações */}
          <Box
            bg="white"
            borderRadius="xl"
            boxShadow="sm"
            overflow="hidden"
            borderWidth="1px"
            borderColor="gray.100"
          >
            {/* Foto */}
            <Box position="relative" height="220px">
              <NextImage
                src={chamado.foto_url}
                alt="Foto do chamado"
                fill
                style={{ objectFit: 'cover' }}
                priority
              />
              <Box position="absolute" top={3} right={3}>
                <StatusChip status={chamado.status} elevated />
              </Box>
            </Box>

            {/* Informações */}
            <VStack spacing={4} align="stretch" p={5}>
              <HStack justify="space-between">
                {categoria && (
                  <HStack spacing={2}>
                    <Box as="span" fontSize="2xl">{categoria.icone}</Box>
                    <Text fontWeight="bold" color="gray.700">{categoria.nome}</Text>
                  </HStack>
                )}
                <Text color="gray.500" fontSize="xs" fontWeight="medium">
                  {new Date(chamado.criado_em).toLocaleDateString('pt-BR')}
                </Text>
              </HStack>

              <Divider />

              <Box>
                <Text fontWeight="bold" color="gray.800" fontSize="lg" mb={1}>
                  {chamado.titulo}
                </Text>

                {chamado.descricao && (
                  <Text color="gray.600" fontSize="md" lineHeight="tall">
                    {chamado.descricao}
                  </Text>
                )}

                {chamado.endereco && (
                  <Text color="gray.500" fontSize="sm" mt={3}>
                    {chamado.endereco}
                  </Text>
                )}
              </Box>
            </VStack>
          </Box>

          {/* Timeline de status */}
          <Box px={4} py={3}>
            <TimelineStatus statusAtual={chamado.status} />
          </Box>

          {/* Confirmação discreta de resolução (D-07) */}
          {chamado.status === 'RESOLVIDO' && (
            <InfoBanner
              variante="success"
              titulo="Problema resolvido"
              descricao="Obrigado por colaborar com sua cidade!"
            />
          )}

          {/* Cartão informativo WhatsApp */}
          <InfoBanner
            variante="info"
            icon={MessageCircle}
            titulo="Acompanhamento via WhatsApp"
            descricao="Você receberá uma mensagem quando houver atualização neste chamado."
          />
        </VStack>
      </Container>

      {/* Overlay de celebração — exibido uma vez por chamado resolvido */}
      {perfil && (
        <CelebracaoOverlay
          isOpen={showCelebration}
          onClose={closeCelebration}
          totalResolvidos={perfil.total_resolvidos}
        />
      )}
    </>
  )
}
