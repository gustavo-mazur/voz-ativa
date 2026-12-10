import { Box, Skeleton, Text } from '@chakra-ui/react'
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Panel } from '@/components/ui/Panel'
import { TOOLTIP_STYLE } from '@/components/GraficoEvolucaoMensal'
import type { PorCategoria } from '@/hooks/useDashboard'

const COLORS = ['#1A56DB', '#22C55E', '#F59E0B', '#8B5CF6', '#F43F5E', '#06B6D4', '#EC4899']

interface Props {
  data: PorCategoria[] | undefined
  isLoading: boolean
}

export function GraficoPorCategoria({ data, isLoading }: Props) {
  if (isLoading || !data) return <Skeleton height="300px" borderRadius="xl" />

  const chartData = data.map((d) => ({ name: d.categoria, value: d.total }))
  const total = chartData.reduce((acc, d) => acc + d.value, 0)

  return (
    <Panel title="Por Categoria">
      {chartData.length === 0 ? (
        <Text color="gray.400" textAlign="center" py={8}>
          Sem dados no período
        </Text>
      ) : (
        <Box position="relative">
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="46%"
                innerRadius={58}
                outerRadius={86}
                paddingAngle={2}
                cornerRadius={4}
                stroke="none"
              >
                {chartData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 13 }} />
            </PieChart>
          </ResponsiveContainer>
          {/* Total no centro do donut (46% é o cy do Pie) */}
          <Box
            position="absolute"
            top="46%"
            left="50%"
            transform="translate(-50%, -50%)"
            textAlign="center"
            pointerEvents="none"
          >
            <Text fontFamily="mono" fontSize="2xl" fontWeight={700} color="gray.900" lineHeight={1}>
              {total}
            </Text>
            <Text fontSize="2xs" color="gray.400" textTransform="uppercase" letterSpacing="0.08em">
              total
            </Text>
          </Box>
        </Box>
      )}
    </Panel>
  )
}
