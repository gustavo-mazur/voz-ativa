import { HStack, Skeleton, Text } from '@chakra-ui/react'
import { CircleCheck } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { env } from '@/env'
import { isRecord } from '@/lib/guards'

async function fetchMunicipioStats() {
  // 1. Obter o id do município pelo slug
  const { data: municipio, error: mError } = await supabase
    .from('municipios')
    .select('id')
    .eq('slug', env.NEXT_PUBLIC_MUNICIPIO_SLUG)
    .single()

  if (mError || !isRecord(municipio) || typeof municipio['id'] !== 'string') {
    throw new Error('Município não encontrado')
  }

  const municipioId = municipio['id']

  // 2. Contagens paralelas (head: true evita tráfego de dados)
  const [chamadosRes, resolvidosRes] = await Promise.all([
    supabase
      .from('chamados')
      .select('id', { count: 'exact', head: true })
      .eq('municipio_id', municipioId),
    supabase
      .from('chamados')
      .select('id', { count: 'exact', head: true })
      .eq('municipio_id', municipioId)
      .eq('status', 'RESOLVIDO'),
  ])

  return {
    totalChamados: chamadosRes.count ?? 0,
    totalResolvidos: resolvidosRes.count ?? 0,
  }
}

function formatarNumero(val: number): string {
  return val.toLocaleString('pt-BR')
}

/**
 * Prova social do piloto em uma linha: pill compacta flutuando sobre o mapa,
 * no lugar do antigo cartão de três métricas.
 */
export function ContadorMunicipio() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['municipio-stats', env.NEXT_PUBLIC_MUNICIPIO_SLUG],
    queryFn: fetchMunicipioStats,
    staleTime: 5 * 60 * 1000, // 5 minutos de cache ativo
  })

  if (isLoading) {
    return <Skeleton height="40px" width="210px" borderRadius="full" />
  }

  // Oculta se houver erro ou zero chamados (não mostrar widget vazio no início do piloto)
  if (isError || !data || data.totalChamados === 0) {
    return null
  }

  return (
    <HStack
      id="contador-municipio"
      w="fit-content"
      spacing={2}
      minH="40px"
      px={3.5}
      py={2}
      bg="white"
      borderWidth="1px"
      borderColor="gray.200"
      borderRadius="full"
      shadow="lg"
    >
      <CircleCheck size={16} strokeWidth={2.4} color="var(--chakra-colors-green-600)" />
      <Text fontSize="sm" color="gray.700" whiteSpace="nowrap">
        <Text as="span" fontWeight={700} color="gray.900">
          {formatarNumero(data.totalResolvidos)}
        </Text>
        {' de '}
        <Text as="span" fontWeight={700} color="gray.900">
          {formatarNumero(data.totalChamados)}
        </Text>
        {' resolvidos'}
      </Text>
    </HStack>
  )
}
