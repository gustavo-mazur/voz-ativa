import { useMemo, useState } from 'react'
import {
  Badge,
  Box,
  HStack,
  Skeleton,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
} from '@chakra-ui/react'
import { Panel } from '@/components/ui/Panel'
import type { PorSecretaria } from '@/hooks/useDashboard'

type ColOrdem = 'secretaria' | 'abertos' | 'resolvidos' | 'tempoMedioDias' | 'taxa'
type Direcao = 'asc' | 'desc'

interface Props {
  data: PorSecretaria[] | undefined
  isLoading: boolean
}

function taxa(sec: PorSecretaria): number {
  return sec.total > 0 ? (sec.resolvidos / sec.total) * 100 : 0
}

function taxaCor(pct: number): string {
  if (pct >= 60) return 'green.500'
  if (pct >= 30) return 'amber.400'
  return 'red.500'
}

export function TabelaSecretarias({ data, isLoading }: Props) {
  const [colOrdem, setColOrdem] = useState<ColOrdem>('resolvidos')
  const [direcao, setDirecao] = useState<Direcao>('desc')

  function handleSort(col: ColOrdem) {
    if (col === colOrdem) {
      setDirecao((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setColOrdem(col)
      setDirecao('desc')
    }
  }

  const rows = useMemo(() => {
    if (!data) return []
    return [...data].sort((a, b) => {
      let av: number | string
      let bv: number | string
      switch (colOrdem) {
        case 'secretaria':    av = a.secretaria;             bv = b.secretaria;             break
        case 'abertos':       av = a.total - a.resolvidos;   bv = b.total - b.resolvidos;   break
        case 'resolvidos':    av = a.resolvidos;             bv = b.resolvidos;             break
        case 'tempoMedioDias':av = a.tempoMedioDias;         bv = b.tempoMedioDias;         break
        case 'taxa':          av = taxa(a);                  bv = taxa(b);                  break
      }
      if (typeof av === 'string' && typeof bv === 'string') {
        return direcao === 'asc' ? av.localeCompare(bv, 'pt-BR') : bv.localeCompare(av, 'pt-BR')
      }
      return direcao === 'asc' ? (av as number) - (bv as number) : (bv as number) - (av as number)
    })
  }, [data, colOrdem, direcao])

  if (isLoading || !data) return <Skeleton height="300px" borderRadius="xl" />

  function SortIndicator({ col }: { col: ColOrdem }) {
    if (col !== colOrdem) return <span style={{ color: '#D1D5DB', marginLeft: 3 }}>⇅</span>
    return <span style={{ color: '#1A56DB', marginLeft: 3 }}>{direcao === 'asc' ? '▲' : '▼'}</span>
  }

  function ThSort({
    col,
    isNumeric,
    children,
  }: {
    col: ColOrdem
    isNumeric?: boolean
    children: React.ReactNode
  }) {
    return (
      <Th
        isNumeric={isNumeric}
        cursor="pointer"
        userSelect="none"
        whiteSpace="nowrap"
        fontSize="2xs"
        letterSpacing="0.08em"
        color="gray.500"
        onClick={() => handleSort(col)}
        _hover={{ color: 'gray.800' }}
        aria-sort={col === colOrdem ? (direcao === 'asc' ? 'ascending' : 'descending') : 'none'}
      >
        {children}
        <SortIndicator col={col} />
      </Th>
    )
  }

  return (
    <Panel title="Por Secretaria">
      {rows.length === 0 ? (
        <Text color="gray.400" textAlign="center" py={8}>
          Sem dados no período
        </Text>
      ) : (
        <Box overflowX="auto" mx={-5} px={5}>
          <Table size="sm" variant="simple">
            <Thead>
              <Tr>
                <ThSort col="secretaria">Secretaria</ThSort>
                <ThSort col="abertos"        isNumeric>Abertos</ThSort>
                <ThSort col="resolvidos"     isNumeric>Resolvidos</ThSort>
                <ThSort col="tempoMedioDias" isNumeric>Tempo médio</ThSort>
                <ThSort col="taxa"           isNumeric>Taxa</ThSort>
              </Tr>
            </Thead>
            <Tbody>
              {rows.map((sec) => {
                const abertos = sec.total - sec.resolvidos
                const taxaPct = Math.round(taxa(sec))
                return (
                  <Tr key={sec.secretaria} _hover={{ bg: 'gray.50' }}>
                    <Td fontSize="sm" fontWeight={500} maxW="200px" isTruncated title={sec.secretaria}>
                      {sec.secretaria}
                    </Td>
                    <Td isNumeric>
                      <Badge
                        colorScheme={abertos > 0 ? 'red' : 'gray'}
                        variant="subtle"
                        fontFamily="mono"
                      >
                        {abertos}
                      </Badge>
                    </Td>
                    <Td isNumeric>
                      <Badge colorScheme="green" variant="subtle" fontFamily="mono">
                        {sec.resolvidos}
                      </Badge>
                    </Td>
                    <Td isNumeric fontSize="xs" fontFamily="mono" color="gray.600" whiteSpace="nowrap">
                      {sec.tempoMedioDias.toFixed(1)} dias
                    </Td>
                    <Td isNumeric>
                      <HStack spacing={2} justify="flex-end">
                        <Box w="52px" h="6px" bg="gray.100" borderRadius="full" overflow="hidden">
                          <Box
                            w={`${taxaPct}%`}
                            h="full"
                            bg={taxaCor(taxaPct)}
                            borderRadius="full"
                            transition="width 0.4s ease"
                          />
                        </Box>
                        <Text
                          as="span"
                          fontFamily="mono"
                          fontSize="xs"
                          fontWeight={600}
                          color="gray.700"
                          minW="38px"
                          textAlign="right"
                        >
                          {taxaPct}%
                        </Text>
                      </HStack>
                    </Td>
                  </Tr>
                )
              })}
            </Tbody>
          </Table>
        </Box>
      )}
    </Panel>
  )
}
