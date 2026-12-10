import { Badge, Box, Flex, HStack, Skeleton, Text, VStack } from '@chakra-ui/react'
import { useQuery } from '@tanstack/react-query'
import {
  Bar,
  BarChart,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Panel } from '@/components/ui/Panel'
import { TOOLTIP_STYLE } from '@/components/GraficoEvolucaoMensal'
import { useAdminAuthStore } from '@/stores/adminAuthStore'
import { usePeriodoStore } from '@/stores/periodoStore'
import type { MetricasCidadaosResponse } from '@/pages/api/metricas-cidadaos'

const NIVEL_CORES = {
  OBSERVADOR: '#4D89F8',
  FISCAL: '#F59E0B',
  GUARDIAO: '#22C55E',
}

const NIVEL_LABELS = {
  OBSERVADOR: 'Observador',
  FISCAL: 'Fiscal',
  GUARDIAO: 'Guardião',
}

function KpiMini({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <Box flex={1} textAlign="center" py={4} px={2}>
      <Text fontFamily="mono" fontSize="2xl" fontWeight={700} color="brand.600" lineHeight={1}>
        {value}
      </Text>
      {sub && (
        <Text fontSize="xs" color="gray.400" mt={1}>
          {sub}
        </Text>
      )}
      <Text
        fontSize="2xs"
        color="gray.500"
        fontWeight={700}
        mt={1.5}
        textTransform="uppercase"
        letterSpacing="0.08em"
      >
        {label}
      </Text>
    </Box>
  )
}

export function MetricasCidadaos() {
  const perfil = useAdminAuthStore((s) => s.perfil)
  const { periodo } = usePeriodoStore()

  const { data, isLoading } = useQuery<MetricasCidadaosResponse>({
    queryKey: [
      'metricas-cidadaos',
      perfil?.municipio_id,
      periodo.inicio.toISOString(),
      periodo.fim.toISOString(),
    ],
    queryFn: async () => {
      const params = new URLSearchParams({
        municipio_id: perfil!.municipio_id,
        inicio: periodo.inicio.toISOString(),
        fim: periodo.fim.toISOString(),
      })
      // fallow-ignore-next-line
      const res = await fetch(`/api/metricas-cidadaos?${params}`)
      if (!res.ok) throw new Error('Erro ao buscar métricas de cidadãos')
      return res.json() as Promise<MetricasCidadaosResponse>
    },
    enabled: !!perfil?.municipio_id,
  })

  if (isLoading || !data) return <Skeleton height="260px" borderRadius="xl" />

  const taxaAtiva =
    data.totalCadastrados > 0
      ? Math.round((data.ativosNoPeriodo / data.totalCadastrados) * 100)
      : 0

  const chartData = [
    {
      name: 'Níveis',
      OBSERVADOR: data.niveis.OBSERVADOR,
      FISCAL: data.niveis.FISCAL,
      GUARDIAO: data.niveis.GUARDIAO,
    },
  ]

  return (
    <Panel title="Engajamento dos Cidadãos">
      {/* KPIs */}
      <Flex
        borderWidth="1px"
        borderColor="gray.100"
        borderRadius="lg"
        bg="gray.50"
        mb={5}
        overflow="hidden"
      >
        <Box flex={1} borderRightWidth="1px" borderRightColor="gray.200">
          <KpiMini label="Cadastrados" value={data.totalCadastrados} />
        </Box>
        <Box flex={1} borderRightWidth="1px" borderRightColor="gray.200">
          <KpiMini
            label="Ativos no período"
            value={data.ativosNoPeriodo}
            sub={`${taxaAtiva}% do total`}
          />
        </Box>
        <Box flex={1}>
          <KpiMini
            label="Taxa de ativação"
            value={`${taxaAtiva}%`}
            sub={`${data.ativosNoPeriodo} de ${data.totalCadastrados}`}
          />
        </Box>
      </Flex>

      {/* Distribuição de níveis */}
      <VStack align="stretch" spacing={2} mb={4}>
        <Text
          fontSize="2xs"
          fontWeight={700}
          color="gray.500"
          textTransform="uppercase"
          letterSpacing="0.08em"
        >
          Distribuição de Níveis
        </Text>
        {data.totalCadastrados > 0 ? (
          <ResponsiveContainer width="100%" height={80}>
            <BarChart
              layout="vertical"
              data={chartData}
              margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
            >
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="name" hide />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value, name) => [
                  `${String(value)} cidadãos`,
                  NIVEL_LABELS[String(name) as keyof typeof NIVEL_LABELS] ?? String(name),
                ]}
              />
              <Legend
                formatter={(value: string) =>
                  `${NIVEL_LABELS[value as keyof typeof NIVEL_LABELS] ?? value} (${
                    data.niveis[value as keyof typeof data.niveis]
                  })`
                }
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: 13 }}
              />
              <Bar
                dataKey="OBSERVADOR"
                stackId="niveis"
                fill={NIVEL_CORES.OBSERVADOR}
                radius={[6, 0, 0, 6]}
              />
              <Bar dataKey="FISCAL" stackId="niveis" fill={NIVEL_CORES.FISCAL} />
              <Bar
                dataKey="GUARDIAO"
                stackId="niveis"
                fill={NIVEL_CORES.GUARDIAO}
                radius={[0, 6, 6, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <Text color="gray.400" fontSize="sm" textAlign="center" py={4}>
            Nenhum cidadão cadastrado
          </Text>
        )}
      </VStack>

      {/* Cidadão mais ativo */}
      {data.maisAtivo && (
        <HStack
          bg="brand.50"
          borderWidth="1px"
          borderColor="brand.100"
          borderRadius="lg"
          px={4}
          py={2.5}
          spacing={3}
          justify="space-between"
        >
          <Text fontSize="sm" color="gray.600" fontWeight={500}>
            Cidadão mais ativo no período
          </Text>
          <HStack spacing={2}>
            <Text fontSize="sm" fontWeight={700} color="brand.700">
              {data.maisAtivo.nickname}
            </Text>
            <Badge colorScheme="blue" variant="subtle" fontFamily="mono">
              {data.maisAtivo.chamados}{' '}
              {data.maisAtivo.chamados === 1 ? 'chamado' : 'chamados'}
            </Badge>
          </HStack>
        </HStack>
      )}
    </Panel>
  )
}
