import { useState, useEffect } from 'react'

export type SortCol = 'criado_em' | 'resolvido_em' | 'status' | 'urgencia' | 'secretaria' | 'categorias_nome' | 'chamados_count' | 'duracao_dias'
export type SortDir = 'asc' | 'desc'

export const SERVER_SORT = new Set<SortCol>(['criado_em', 'resolvido_em', 'status', 'urgencia', 'secretaria'])
export const PAGE_SIZE = 25

export function useHistoricoFiltros() {
  const [page, setPage] = useState(0)
  const [busca, setBusca] = useState('')
  const [buscaDebounced, setBuscaDebounced] = useState('')
  const [filtroStatus, setFiltroStatus] = useState('')
  const [filtroCategoria, setFiltroCategoria] = useState('')
  const [filtroSecretaria, setFiltroSecretaria] = useState('')
  const [sortCol, setSortCol] = useState<SortCol>('criado_em')
  const [sortDir, setSortDir] = useState<SortDir>('desc')

  useEffect(() => {
    const id = setTimeout(() => setBuscaDebounced(busca), 300)
    return () => clearTimeout(id)
  }, [busca])

  useEffect(() => {
    setPage(0)
  }, [buscaDebounced, filtroStatus, filtroCategoria, filtroSecretaria])

  function handleSort(col: SortCol) {
    if (col === sortCol) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortCol(col)
      setSortDir('desc')
    }
    setPage(0)
  }

  function limparFiltros() {
    setBusca('')
    setFiltroStatus('')
    setFiltroCategoria('')
    setFiltroSecretaria('')
  }

  const filtrosAtivos = Boolean(busca || filtroStatus || filtroCategoria || filtroSecretaria)
  const numFiltros = (busca ? 1 : 0) + (filtroStatus ? 1 : 0) + (filtroCategoria ? 1 : 0) + (filtroSecretaria ? 1 : 0)
  const apiSortCol = SERVER_SORT.has(sortCol) ? sortCol : 'criado_em'
  const apiSortDir = SERVER_SORT.has(sortCol) ? sortDir : 'desc'

  return {
    page, setPage,
    busca, setBusca, buscaDebounced,
    filtroStatus, setFiltroStatus,
    filtroCategoria, setFiltroCategoria,
    filtroSecretaria, setFiltroSecretaria,
    sortCol, sortDir, apiSortCol, apiSortDir,
    handleSort, limparFiltros, filtrosAtivos, numFiltros
  }
}
