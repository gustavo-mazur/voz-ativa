import { Button, HStack } from '@chakra-ui/react'
import { usePeriodoStore, LABELS_PERIODO, type OpcaoPeriodo } from '@/stores/periodoStore'

const OPCOES: OpcaoPeriodo[] = ['7d', '30d', '90d', '180d', 'all']

/** Controle segmentado de período: trilho cinza com a opção ativa em branco elevado. */
export function FiltroPeriodo() {
  const { opcao, setOpcao } = usePeriodoStore()

  return (
    <HStack
      spacing={1}
      p={1}
      bg="gray.100"
      borderRadius="lg"
      borderWidth="1px"
      borderColor="gray.200"
      w="fit-content"
      flexWrap="wrap"
    >
      {OPCOES.map((op) => {
        const ativo = opcao === op
        return (
          <Button
            key={op}
            size="sm"
            variant="unstyled"
            display="inline-flex"
            alignItems="center"
            px={3.5}
            h="30px"
            fontSize="xs"
            fontWeight={ativo ? 700 : 500}
            borderRadius="md"
            bg={ativo ? 'white' : 'transparent'}
            color={ativo ? 'brand.600' : 'gray.500'}
            shadow={ativo ? 'card' : 'none'}
            transition="all 0.15s"
            _hover={{ color: ativo ? 'brand.600' : 'gray.700' }}
            onClick={() => setOpcao(op)}
            aria-pressed={ativo}
          >
            {LABELS_PERIODO[op]}
          </Button>
        )
      })}
    </HStack>
  )
}
