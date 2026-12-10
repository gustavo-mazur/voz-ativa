import { useMemo } from 'react'
import { useRouter } from 'next/router'
import { Table, Thead, Tbody, Tr, Th, Td, Skeleton, Text, HStack, Flex, Box, Button } from '@chakra-ui/react'
import { SearchX, X } from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState'
import { Paginacao } from '@/components/ui/Paginacao'
import { StatusChip } from '@/components/ui/StatusChip'
import { BadgeUrgencia } from '@/components/BadgeUrgencia'
import type { UrgenciaChamado } from '@/hooks/useIncidentes'
import type { IncidenteHistorico } from '@/pages/api/historico'
import { SERVER_SORT, type SortCol, type SortDir } from '@/hooks/useHistoricoFiltros'

export function HistoricoTabela({
  data, isLoading, page, setPage, totalPages, sortCol, sortDir, handleSort, filtrosAtivos, limparFiltros
}: {
  data: any
  isLoading: boolean
  page: number
  setPage: (p: number) => void
  totalPages: number
  sortCol: SortCol
  sortDir: SortDir
  handleSort: (col: SortCol) => void
  filtrosAtivos: boolean
  limparFiltros: () => void
}) {
  const router = useRouter()

  const rows = useMemo<IncidenteHistorico[]>(() => {
    if (!data?.data) return []
    if (SERVER_SORT.has(sortCol)) return data.data

    return [...data.data].sort((a, b) => {
      let av: number | string
      let bv: number | string
      switch (sortCol) {
        case 'categorias_nome':
          av = a.categorias?.nome ?? ''
          bv = b.categorias?.nome ?? ''
          break
        case 'chamados_count':
          av = a.chamados_count
          bv = b.chamados_count
          break
        case 'duracao_dias':
          av = a.duracao_dias ?? -1
          bv = b.duracao_dias ?? -1
          break
        default: return 0
      }
      if (typeof av === 'string') return sortDir === 'asc' ? av.localeCompare(bv as string, 'pt-BR') : (bv as string).localeCompare(av, 'pt-BR')
      return sortDir === 'asc' ? (av as number) - (bv as number) : (bv as number) - (av as number)
    })
  }, [data, sortCol, sortDir])

  function SortIndicator({ col }: { col: SortCol }) {
    if (col !== sortCol) return <span style={{ color: '#D1D5DB', marginLeft: 3 }}>⇅</span>
    return <span style={{ color: '#1A56DB', marginLeft: 3 }}>{sortDir === 'asc' ? '▲' : '▼'}</span>
  }

  function ThSort({ col, isNumeric, children }: { col: SortCol, isNumeric?: boolean, children: React.ReactNode }) {
    return (
      <Th isNumeric={isNumeric} cursor="pointer" userSelect="none" whiteSpace="nowrap" fontSize="2xs" letterSpacing="0.08em" color="gray.500" bg="gray.50" onClick={() => handleSort(col)} _hover={{ color: 'gray.800' }} aria-sort={col === sortCol ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}>
        {children}<SortIndicator col={col} />
      </Th>
    )
  }

  return (
    <Box bg="white" borderWidth="1px" borderColor="gray.200" borderRadius="xl" shadow="card" overflow="hidden">
      <Box overflowX="auto">
        <Table size="sm" variant="simple">
          <Thead>
            <Tr>
              <ThSort col="categorias_nome">Categoria</ThSort>
              <ThSort col="chamados_count" isNumeric>Chamados</ThSort>
              <ThSort col="status">Status</ThSort>
              <ThSort col="urgencia">Urgência</ThSort>
              <ThSort col="secretaria">Secretaria</ThSort>
              <ThSort col="criado_em">Aberto em</ThSort>
              <ThSort col="resolvido_em">Resolvido em</ThSort>
              <ThSort col="duracao_dias" isNumeric>Duração</ThSort>
            </Tr>
          </Thead>
          <Tbody>
            {isLoading ? (
              [1, 2, 3, 4, 5].map((i) => <Tr key={i}>{[1, 2, 3, 4, 5, 6, 7, 8].map((j) => <Td key={j}><Skeleton height="16px" /></Td>)}</Tr>)
            ) : rows.length === 0 ? (
              <Tr><Td colSpan={8} border="none"><EmptyState icon={SearchX} title="Nenhum incidente encontrado" description={filtrosAtivos ? 'Nenhum resultado para a combinação de filtros atual.' : 'Os incidentes resolvidos e em andamento aparecem aqui.'} action={filtrosAtivos ? <Button size="sm" variant="outline" colorScheme="red" leftIcon={<X size={14} />} onClick={limparFiltros}>Resetar filtros</Button> : undefined} /></Td></Tr>
            ) : (
              rows.map((inc) => (
                <Tr key={inc.id} cursor="pointer" transition="background 0.1s" _hover={{ bg: 'gray.50' }} onClick={() => void router.push(`/incidentes/${inc.id}`)}>
                  <Td whiteSpace="nowrap"><HStack spacing={1.5}><Text>{inc.categorias?.icone}</Text><Text fontSize="sm" fontWeight={500}>{inc.categorias?.nome ?? '—'}</Text></HStack></Td>
                  <Td isNumeric fontFamily="mono" fontSize="sm" fontWeight={600} color="gray.700">{inc.chamados_count}</Td>
                  <Td><StatusChip status={inc.status} size="sm" /></Td>
                  <Td><BadgeUrgencia urgencia={inc.urgencia as UrgenciaChamado} /></Td>
                  <Td maxW="200px" isTruncated fontSize="sm" color="gray.600" title={inc.secretaria ?? undefined}>{inc.secretaria ?? <Text as="span" color="gray.400">—</Text>}</Td>
                  <Td fontSize="xs" fontFamily="mono" color="gray.600" whiteSpace="nowrap">{new Date(inc.criado_em).toLocaleDateString('pt-BR')}</Td>
                  <Td fontSize="xs" fontFamily="mono" color="gray.600" whiteSpace="nowrap">{inc.resolvido_em ? new Date(inc.resolvido_em).toLocaleDateString('pt-BR') : <Text as="span" color="gray.400">—</Text>}</Td>
                  <Td isNumeric fontSize="xs" fontFamily="mono" color="gray.600" whiteSpace="nowrap">{inc.duracao_dias !== null ? `${inc.duracao_dias.toFixed(1)} d` : <Text as="span" color="gray.400">—</Text>}</Td>
                </Tr>
              ))
            )}
          </Tbody>
        </Table>
      </Box>
      {!isLoading && (data?.count ?? 0) > 0 && (
        <Flex px={4} py={3} borderTopWidth="1px" borderTopColor="gray.100" justify="space-between" align="center" gap={3} wrap="wrap">
          <Text fontSize="xs" color="gray.500" fontFamily="mono">{(data?.count ?? 0).toLocaleString('pt-BR')} registros · Pág {page + 1} de {Math.max(totalPages, 1)}</Text>
          <Paginacao page={page} totalPages={totalPages} onChange={setPage} />
        </Flex>
      )}
    </Box>
  )
}
