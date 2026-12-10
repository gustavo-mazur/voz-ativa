import { Skeleton, Text } from '@chakra-ui/react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { Panel } from '@/components/ui/Panel'
import type { EvolucaoMensal } from '@/hooks/useDashboard'

const COR_ABERTOS = '#F43F5E'
const COR_RESOLVIDOS = '#22C55E'

export const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: '1px solid #E5E7EB',
  boxShadow: '0 8px 24px rgba(13, 21, 48, 0.12)',
  fontSize: 13,
  fontFamily: 'inherit',
  padding: '8px 12px',
} as const

interface Props {
  data: EvolucaoMensal[] | undefined
  isLoading: boolean
}

export function GraficoEvolucaoMensal({ data, isLoading }: Props) {
  if (isLoading || !data) return <Skeleton height="300px" borderRadius="xl" />

  return (
    <Panel title="Evolução Mensal">
      {data.length === 0 ? (
        <Text color="gray.400" textAlign="center" py={8}>
          Sem dados no período
        </Text>
      ) : (
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={data} margin={{ top: 4, right: 8, left: -16, bottom: 0 }} barGap={4}>
            <CartesianGrid strokeDasharray="4 4" stroke="#E5E7EB" vertical={false} />
            <XAxis
              dataKey="mes"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: '#6B7280' }}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: '#9CA3AF' }}
            />
            <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(26, 86, 219, 0.05)' }} />
            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 13 }} />
            <Bar
              dataKey="abertos"
              name="Abertos"
              fill={COR_ABERTOS}
              radius={[5, 5, 0, 0]}
              maxBarSize={22}
            />
            <Bar
              dataKey="resolvidos"
              name="Resolvidos"
              fill={COR_RESOLVIDOS}
              radius={[5, 5, 0, 0]}
              maxBarSize={22}
            />
          </BarChart>
        </ResponsiveContainer>
      )}
    </Panel>
  )
}
