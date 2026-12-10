import { Button, HStack, IconButton, Text } from '@chakra-ui/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

function paginas(atual: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i)
  const delta = 2
  const result: (number | '…')[] = [0]
  const lo = Math.max(1, atual - delta)
  const hi = Math.min(total - 2, atual + delta)
  if (lo > 1) result.push('…')
  for (let i = lo; i <= hi; i++) result.push(i)
  if (hi < total - 2) result.push('…')
  result.push(total - 1)
  return result
}

interface PaginacaoProps {
  /** Página atual (base 0) */
  page: number
  totalPages: number
  onChange: (page: number) => void
}

/** Paginação do design system: botões quadrados, página ativa em azul sólido. */
export function Paginacao({ page, totalPages, onChange }: PaginacaoProps) {
  if (totalPages <= 1) return null

  return (
    <HStack spacing={1} flexWrap="wrap" justify="center">
      <IconButton
        aria-label="Página anterior"
        icon={<ChevronLeft size={16} />}
        size="sm"
        variant="outline"
        bg="white"
        borderColor="gray.200"
        onClick={() => onChange(page - 1)}
        isDisabled={page === 0}
      />
      {paginas(page, totalPages).map((p, i) =>
        p === '…' ? (
          <Text key={`ellipsis-${i}`} px={1.5} color="gray.400" fontSize="sm">
            …
          </Text>
        ) : (
          <Button
            key={p}
            size="sm"
            minW="32px"
            fontFamily="mono"
            variant={p === page ? 'solid' : 'outline'}
            colorScheme={p === page ? 'blue' : undefined}
            bg={p === page ? undefined : 'white'}
            borderColor={p === page ? undefined : 'gray.200'}
            color={p === page ? undefined : 'gray.600'}
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
          >
            {p + 1}
          </Button>
        ),
      )}
      <IconButton
        aria-label="Próxima página"
        icon={<ChevronRight size={16} />}
        size="sm"
        variant="outline"
        bg="white"
        borderColor="gray.200"
        onClick={() => onChange(page + 1)}
        isDisabled={page >= totalPages - 1}
      />
    </HStack>
  )
}
