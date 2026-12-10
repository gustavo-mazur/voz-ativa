import { Box, Heading, Skeleton, Text } from '@chakra-ui/react'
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
import type { PorSecretaria } from '@/hooks/useDashboard'

interface Props {
  data: PorSecretaria[] | undefined
  isLoading: boolean
}

export function GraficoPorSecretaria({ data, isLoading }: Props) {
  if (isLoading || !data) return <Skeleton height="300px" borderRadius="md" />

  const chartData = data.map((d) => ({
    ...d,
    secretaria: d.secretaria.length > 22 ? d.secretaria.slice(0, 22) + '…' : d.secretaria,
  }))

  return (
    <Box bg="white" p={6} borderRadius="md" shadow="sm">
      <Heading size="sm" mb={4} color="gray.700">
        Por Secretaria
      </Heading>
      {chartData.length === 0 ? (
        <Text color="gray.400" textAlign="center" py={8}>
          Sem dados no período
        </Text>
      ) : (
        <ResponsiveContainer width="100%" height={250}>
          <BarChart
            layout="vertical"
            data={chartData}
            margin={{ top: 4, right: 16, left: 0, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" allowDecimals={false} />
            <YAxis type="category" dataKey="secretaria" width={110} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Legend />
            <Bar dataKey="total" name="Total" fill="#3182CE" />
            <Bar dataKey="resolvidos" name="Resolvidos" fill="#38A169" />
          </BarChart>
        </ResponsiveContainer>
      )}
    </Box>
  )
}
