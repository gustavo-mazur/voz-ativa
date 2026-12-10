import Head from 'next/head'
import NextLink from 'next/link'
import { useState } from 'react'
import {
  Box,
  Button,
  Container,
  HStack,
  Skeleton,
  SkeletonText,
  VStack,
} from '@chakra-ui/react'
import { ArrowRight, Inbox, RefreshCcw, SearchX } from 'lucide-react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import {
  isCategoriaResumo,
  isStatusChamado,
  isStatusFiltroChamado,
  type CategoriaResumo,
  type StatusChamado,
  type StatusFiltroChamado,
} from '@/lib/chamados'
import { isRecord } from '@/lib/guards'
import { ProfileIconLink } from '@/components/ProfileIconLink'
import { AppHeader } from '@/components/ui/AppHeader'
import { CardChamado } from '@/components/ui/CardChamado'
import { EmptyState } from '@/components/ui/EmptyState'
import { FiltroStatusChips, type OpcaoChip } from '@/components/ui/FiltroStatusChips'
import { InfoBanner } from '@/components/ui/InfoBanner'

const PAGE_SIZE = 20

// ── Chips de filtro (design system) ───────────────────────────────
const FILTRO_CHIPS: OpcaoChip<StatusFiltroChamado>[] = [
  { value: 'TODOS', label: 'Todos', dot: 'gray.400' },
  { value: 'ABERTO', label: 'Abertos', dot: 'blue.500' },
  { value: 'EM_ANALISE', label: 'Em análise', dot: 'purple.500' },
  { value: 'EM_EXECUCAO', label: 'Em execução', dot: 'amber.500' },
  { value: 'RESOLVIDO', label: 'Resolvidos', dot: 'green.500' },
]

// ── Tipos estritos ────────────────────────────────────────────────
interface ChamadoItem {
  id: string
  protocolo: string
  titulo: string
  foto_url: string
  status: StatusChamado
  urgencia: 'NORMAL' | 'ATENCAO' | 'CRITICO'
  criado_em: string
  categorias: CategoriaResumo | null
}

// ── Type guards ───────────────────────────────────────────────────
function isChamadoItem(value: unknown): value is ChamadoItem {
  if (!isRecord(value)) return false
  const urg = value['urgencia']
  return (
    typeof value['id'] === 'string' &&
    typeof value['protocolo'] === 'string' &&
    typeof value['titulo'] === 'string' &&
    typeof value['foto_url'] === 'string' &&
    isStatusChamado(value['status']) &&
    (urg === 'NORMAL' || urg === 'ATENCAO' || urg === 'CRITICO') &&
    typeof value['criado_em'] === 'string' &&
    (value['categorias'] === null || isCategoriaResumo(value['categorias']))
  )
}

// ── Hook de dados ─────────────────────────────────────────────────
function useMeusChamados(statusFiltro: StatusFiltroChamado, page: number) {
  const userId = useAuthStore((s) => s.user?.id)

  return useQuery<ChamadoItem[]>({
    queryKey: ['meus-chamados', userId, statusFiltro, page],
    queryFn: async () => {
      if (!userId) return []

      let query = supabase
        .from('chamados')
        .select(
          'id, protocolo, titulo, foto_url, status, urgencia, criado_em, categorias(nome, icone)',
        )
        .eq('usuario_id', userId) // RLS garante isso no banco — filtro aqui é defense in depth
        .order('criado_em', { ascending: false })
        .limit(page * PAGE_SIZE)

      if (statusFiltro !== 'TODOS') {
        query = query.eq('status', statusFiltro)
      }

      const { data, error } = await query
      if (error) throw error

      // Valida cada item antes de retornar — não confia no dado sem verificação
      const rows: unknown[] = Array.isArray(data) ? data : []
      return rows.filter(isChamadoItem)
    },
    enabled: !!userId,
    // Mantém a lista anterior visível ao trocar filtro/página — sem flash de
    // skeleton nem salto de scroll no "Ver mais"
    placeholderData: keepPreviousData,
  })
}

// ── Componente ────────────────────────────────────────────────────
export default function MeusChamadosPage() {
  const [statusFiltro, setStatusFiltro] =
    useState<StatusFiltroChamado>('TODOS')
  const [page, setPage] = useState(1)
  const { data: chamados, isLoading, isFetching, isError, isPlaceholderData, refetch } =
    useMeusChamados(statusFiltro, page)

  const filtroAtivo = statusFiltro !== 'TODOS'
  const listaVazia = !isLoading && !isError && chamados?.length === 0

  return (
    <>
      <Head>
        <title>Meus chamados — Voz Ativa</title>
        <meta
          name="description"
          content="Acompanhe todos os seus chamados reportados"
        />
      </Head>

      <AppHeader titulo="Meus chamados" acao={<ProfileIconLink />} />

      <Container maxW="md" pt={4} pb="calc(env(safe-area-inset-bottom, 0px) + 96px)">
        <VStack spacing={4} align="stretch">

          {/* Filtro por status — chips do design system, com skeleton durante carga */}
          {isLoading ? (
            <HStack spacing={2} pb={1}>
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} height="44px" width={`${60 + i * 10}px`} borderRadius="full" flexShrink={0} />
              ))}
            </HStack>
          ) : (
            <FiltroStatusChips
              opcoes={FILTRO_CHIPS}
              value={statusFiltro}
              onChange={(status) => {
                if (isStatusFiltroChamado(status)) {
                  setStatusFiltro(status)
                  setPage(1)
                }
              }}
            />
          )}

          {/* Loading skeleton — cards com proporções realistas para reduzir layout shift */}
          {isLoading && (
            <VStack spacing={3} align="stretch">
              {Array.from({ length: 4 }).map((_, i) => (
                <Box key={i} p={4} borderRadius="xl" borderWidth="1px" borderColor="gray.100" bg="white">
                  <HStack spacing={3}>
                    <Skeleton boxSize="56px" borderRadius="lg" flexShrink={0} />
                    <VStack align="stretch" flex={1} spacing={2}>
                      <Skeleton height="14px" width="60%" />
                      <SkeletonText noOfLines={1} skeletonHeight="12px" width="40%" />
                    </VStack>
                    <Skeleton height="24px" width="64px" borderRadius="full" />
                  </HStack>
                </Box>
              ))}
            </VStack>
          )}

          {/* Erro — com caminho de recuperação */}
          {isError && (
            <InfoBanner
              variante="error"
              titulo="Erro ao carregar chamados"
              descricao="Verifique sua conexão e tente novamente."
              action={
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<RefreshCcw size={16} strokeWidth={2.2} />}
                  isLoading={isFetching}
                  onClick={() => void refetch()}
                >
                  Tentar novamente
                </Button>
              }
            />
          )}

          {/* Estado vazio — mensagem certa para cada situação */}
          {listaVazia && !filtroAtivo && (
            <EmptyState
              icon={Inbox}
              title="Você ainda não reportou nenhum chamado"
              description="Quando você reportar um problema na cidade, ele aparece aqui para acompanhamento."
              action={
                <Button
                  as={NextLink}
                  href="/novo-chamado"
                  colorScheme="brand"
                  size="md"
                  rightIcon={<ArrowRight size={18} strokeWidth={2.2} />}
                >
                  Reportar agora
                </Button>
              }
            />
          )}
          {listaVazia && filtroAtivo && (
            <EmptyState
              icon={SearchX}
              title="Nenhum chamado com este status"
              description="Ajuste o filtro ou veja todos os seus chamados."
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setStatusFiltro('TODOS')
                    setPage(1)
                  }}
                >
                  Ver todos
                </Button>
              }
            />
          )}

          {/* Lista — esmaece sutilmente enquanto atualiza com dados anteriores */}
          <VStack
            spacing={3}
            align="stretch"
            opacity={isPlaceholderData && isFetching ? 0.6 : 1}
            transition="opacity 0.15s ease-out"
          >
            {(chamados ?? []).map((chamado) => (
              <CardChamado
                key={chamado.id}
                href={`/chamado/${chamado.protocolo}`}
                protocolo={chamado.protocolo}
                titulo={chamado.titulo}
                status={chamado.status}
                urgencia={chamado.urgencia}
                fotoUrl={chamado.foto_url}
                categoriaIcone={chamado.categorias?.icone}
                data={new Date(chamado.criado_em).toLocaleDateString('pt-BR')}
              />
            ))}
          </VStack>

          {!isLoading && (chamados?.length ?? 0) >= page * PAGE_SIZE && (
            <Button
              variant="outline"
              colorScheme="brand"
              isLoading={isFetching}
              onClick={() => setPage((current) => current + 1)}
            >
              Ver mais
            </Button>
          )}
        </VStack>
      </Container>
    </>
  )
}
