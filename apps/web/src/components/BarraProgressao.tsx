import { Badge, Box, Progress, Text, VStack } from '@chakra-ui/react'
import {
  NivelUsuario,
  calcularPorcentagemBarra,
  calcularProgressao,
  calcularProximoNivel,
} from '@/lib/gamificacao'

interface BarraProgressaoProps {
  totalResolvidos: number
}

const NIVEL_BADGE_SCHEME: Record<NivelUsuario, string> = {
  OBSERVADOR: 'gray',
  FISCAL: 'blue',
  GUARDIAO: 'purple',
}

export function BarraProgressao({ totalResolvidos }: BarraProgressaoProps) {
  const progresso = calcularProgressao(totalResolvidos)
  const proximo = calcularProximoNivel(totalResolvidos)
  const porcentagem = calcularPorcentagemBarra(totalResolvidos)

  return (
    <VStack align="stretch" spacing={3} w="100%">
      <Box>
        <Badge
          colorScheme={NIVEL_BADGE_SCHEME[progresso.nivel]}
          variant="solid"
          px={3}
          py={1}
          borderRadius="full"
          fontSize="sm"
          fontWeight="bold"
        >
          {progresso.icone} {progresso.titulo}
        </Badge>
      </Box>

      <Progress
        value={porcentagem}
        size="md"
        colorScheme={
          progresso.nivel === 'GUARDIAO'
            ? 'purple'
            : progresso.nivel === 'FISCAL'
              ? 'blue'
              : 'gray'
        }
        borderRadius="full"
        hasStripe={progresso.nivel === 'GUARDIAO'}
        isAnimated={progresso.nivel === 'GUARDIAO'}
        role="progressbar"
        aria-valuenow={Math.round(porcentagem)}
        aria-valuemin={0}
        aria-valuemax={100}
        sx={{
          '& > div': {
            transition: 'width 0.6s ease-in-out',
          },
        }}
      />

      <Box>
        {proximo ? (
          <Text fontSize="sm" color="gray.600">
            Faltam {proximo.faltam} chamado{proximo.faltam > 1 ? 's' : ''}{' '}
            resolvido{proximo.faltam > 1 ? 's' : ''} para se tornar{' '}
            {proximo.proximo === 'FISCAL'
              ? 'Fiscal da Cidade 🏅'
              : 'Guardião da Cidade 🏆'}
          </Text>
        ) : (
          <Text fontSize="sm" color="purple.600" fontWeight="semibold">
            Você atingiu o nível máximo 🏆
          </Text>
        )}
      </Box>
    </VStack>
  )
}
