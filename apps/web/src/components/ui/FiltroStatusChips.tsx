import { Box, Button, HStack } from '@chakra-ui/react'

export interface OpcaoChip<T extends string = string> {
  value: T
  label: string
  /** Cor do ponto indicador (token Chakra, ex.: 'brand.500') */
  dot?: string
}

interface FiltroStatusChipsProps<T extends string> {
  opcoes: OpcaoChip<T>[]
  value: T
  onChange: (value: T) => void
}

/**
 * Chips de filtro do design system: pílulas com ponto colorido, ativa em brand.50.
 * Altura mínima de 44px para área de toque confortável no mobile.
 */
export function FiltroStatusChips<T extends string>({
  opcoes,
  value,
  onChange,
}: FiltroStatusChipsProps<T>) {
  return (
    <HStack
      spacing={2}
      overflowX="auto"
      pb={1}
      sx={{
        '::-webkit-scrollbar': { display: 'none' },
        scrollbarWidth: 'none',
      }}
    >
      {opcoes.map((op) => {
        const ativo = op.value === value
        return (
          <Button
            key={op.value}
            size="sm"
            minH="44px"
            px={4}
            flexShrink={0}
            borderRadius="full"
            fontSize="sm"
            fontWeight={ativo ? 700 : 500}
            variant="outline"
            bg={ativo ? 'brand.50' : 'white'}
            borderColor={ativo ? 'brand.300' : 'gray.200'}
            color={ativo ? 'brand.700' : 'gray.600'}
            transition="all 0.15s"
            _hover={{ borderColor: ativo ? 'brand.300' : 'gray.300', bg: ativo ? 'brand.50' : 'gray.50' }}
            onClick={() => onChange(op.value)}
            aria-pressed={ativo}
            leftIcon={
              op.dot ? <Box w="7px" h="7px" borderRadius="full" bg={op.dot} /> : undefined
            }
            iconSpacing={1.5}
          >
            {op.label}
          </Button>
        )
      })}
    </HStack>
  )
}
