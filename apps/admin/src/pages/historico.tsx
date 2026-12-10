import Head from 'next/head'
import { useState } from 'react'
import { Badge, Box, Button, Container, Flex, HStack, Input, InputGroup, InputLeftElement, Select, Skeleton, Spinner, Text, VStack, useToast } from '@chakra-ui/react'
import { FileDown, Search, X } from 'lucide-react'
import { AdminLayout } from '@/components/AdminLayout'
import { statusLabel } from '@/components/ui/StatusChip'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { useAdminAuthStore } from '@/stores/adminAuthStore'
import { HistoricoTabela } from '@/components/historico/HistoricoTabela'
import { useHistoricoFiltros, PAGE_SIZE } from '@/hooks/useHistoricoFiltros'
import type { HistoricoResponse, IncidenteHistorico } from '@/pages/api/historico'

function toCsv(rows: IncidenteHistorico[], slug: string): void {
  const headers = ['Categoria', 'Ícone', 'Chamados', 'Status', 'Urgência', 'Secretaria', 'Aberto em', 'Resolvido em', 'Duração (dias)', 'Endereço']
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`
  const lines = [headers.map(escape).join(','), ...rows.map((inc) => [inc.categorias?.nome ?? '', inc.categorias?.icone ?? '', String(inc.chamados_count), statusLabel(inc.status), inc.urgencia, inc.secretaria ?? '', new Date(inc.criado_em).toLocaleString('pt-BR'), inc.resolvido_em ? new Date(inc.resolvido_em).toLocaleString('pt-BR') : '', inc.duracao_dias !== null ? inc.duracao_dias.toFixed(1) : '', inc.endereco_aproximado ?? ''].map(escape).join(','))]
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `historico-${slug}.csv`; a.click(); URL.revokeObjectURL(url)
}

export default function Historico() {
  const toast = useToast()
  const perfil = useAdminAuthStore((s) => s.perfil)
  const municipio_id = perfil?.municipio_id ?? ''
  const [isExporting, setIsExporting] = useState(false)
  const { page, setPage, busca, setBusca, buscaDebounced, filtroStatus, setFiltroStatus, filtroCategoria, setFiltroCategoria, filtroSecretaria, setFiltroSecretaria, sortCol, sortDir, apiSortCol, apiSortDir, handleSort, limparFiltros, filtrosAtivos, numFiltros } = useHistoricoFiltros()

  const { data: filtrosData } = useQuery({
    queryKey: ['historico-filtros', municipio_id],
    queryFn: async (): Promise<HistoricoResponse> => { const p = new URLSearchParams({ municipio_id, page: '0', include_filtros: 'true' }); /* fallow-ignore-next-line */ const res = await fetch(`/api/historico?${p.toString()}`); if (!res.ok) throw new Error(`HTTP ${res.status}`); return res.json() },
    enabled: !!municipio_id, staleTime: 5 * 60 * 1000,
  })

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['historico', municipio_id, page, buscaDebounced, filtroStatus, filtroCategoria, filtroSecretaria, apiSortCol, apiSortDir],
    queryFn: async (): Promise<HistoricoResponse> => {
      const p = new URLSearchParams({ municipio_id, page: String(page), sort_col: apiSortCol, sort_dir: apiSortDir })
      if (buscaDebounced) p.set('busca', buscaDebounced)
      if (filtroStatus) p.set('status', filtroStatus)
      if (filtroCategoria) p.set('categoria', filtroCategoria)
      if (filtroSecretaria) p.set('secretaria', filtroSecretaria)
      // fallow-ignore-next-line
      const res = await fetch(`/api/historico?${p.toString()}`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return res.json()
    },
    enabled: !!municipio_id, staleTime: 30 * 1000, placeholderData: keepPreviousData,
  })

  async function handleExportCsv() {
    if (!municipio_id || isExporting) return
    setIsExporting(true)
    try {
      const p = new URLSearchParams({ municipio_id, all: 'true', sort_col: apiSortCol, sort_dir: apiSortDir })
      if (buscaDebounced) p.set('busca', buscaDebounced); if (filtroStatus) p.set('status', filtroStatus)
      if (filtroCategoria) p.set('categoria', filtroCategoria); if (filtroSecretaria) p.set('secretaria', filtroSecretaria)
      /* fallow-ignore-next-line */
      const res = await fetch(`/api/historico?${p.toString()}`); if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json(); toCsv(json.data, json.municipio_slug)
    } catch (err) { toast({ title: 'Erro ao exportar', status: 'error', duration: 4000 }) } finally { setIsExporting(false) }
  }

  return (
    <>
      <Head><title>Histórico de Incidentes — Voz Ativa</title></Head>
      <AdminLayout title="Histórico de Incidentes" actions={<>{isFetching && !isLoading && <Spinner size="xs" color="gray.400" />}<Button variant="outline" size="sm" leftIcon={<FileDown size={15} />} onClick={() => void handleExportCsv()} isLoading={isExporting} isDisabled={!data || data.count === 0}>Exportar CSV</Button></>}>
        <Container maxW="container.xl" py={{ base: 6, md: 8 }}>
          <VStack spacing={5} align="stretch">
            <Box bg="white" borderWidth="1px" borderColor="gray.200" borderRadius="xl" shadow="card" overflow="hidden">
              <Flex gap={3} wrap="wrap" p={4} borderBottomWidth="1px" borderBottomColor="gray.100">
                <InputGroup maxW="280px" size="sm"><InputLeftElement color="gray.400"><Search size={15} /></InputLeftElement><Input placeholder="Buscar..." value={busca} onChange={(e) => setBusca(e.target.value)} /></InputGroup>
                <Select size="sm" maxW="180px" value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)}><option value="">Todos os status</option><option value="ABERTO">Aberto</option><option value="EM_ANDAMENTO">Em andamento</option><option value="RESOLVIDO">Resolvido</option></Select>
                <Select size="sm" maxW="220px" value={filtroCategoria} onChange={(e) => setFiltroCategoria(e.target.value)} isDisabled={!filtrosData?.filtros}><option value="">Todas as categorias</option>{filtrosData?.filtros?.categorias.map((c) => <option key={c.nome} value={c.nome}>{c.icone} {c.nome}</option>)}</Select>
                <Select size="sm" maxW="260px" value={filtroSecretaria} onChange={(e) => setFiltroSecretaria(e.target.value)} isDisabled={!filtrosData?.filtros}><option value="">Todas as secretarias</option>{filtrosData?.filtros?.secretarias.map((s) => <option key={s} value={s}>{s}</option>)}</Select>
                {filtrosAtivos && <Button size="sm" variant="ghost" colorScheme="red" leftIcon={<X size={14} />} onClick={limparFiltros}>Resetar ({numFiltros})</Button>}
              </Flex>
              <HStack px={4} py={2.5} spacing={2} bg="white">
                {isLoading ? <Skeleton height="14px" width="180px" /> : <Text fontSize="sm" color="gray.500"><Text as="span" fontWeight={700} color="gray.800">{(data?.count ?? 0)}</Text> incidentes encontrados</Text>}
                {filtroStatus && <Badge bg="amber.50" color="amber.700" fontSize="2xs">{filtroStatus === 'EM_ANDAMENTO' ? 'Em andamento' : statusLabel(filtroStatus)}</Badge>}
                {filtroCategoria && <Badge bg="brand.50" color="brand.700" fontSize="2xs">{filtroCategoria}</Badge>}
                {filtroSecretaria && <Badge bg="gray.100" color="gray.600" fontSize="2xs">{filtroSecretaria}</Badge>}
              </HStack>
            </Box>
            <HistoricoTabela data={data} isLoading={isLoading} page={page} setPage={setPage} totalPages={Math.ceil((data?.count ?? 0) / PAGE_SIZE)} sortCol={sortCol} sortDir={sortDir} handleSort={handleSort} filtrosAtivos={filtrosAtivos} limparFiltros={limparFiltros} />
          </VStack>
        </Container>
      </AdminLayout>
    </>
  )
}
