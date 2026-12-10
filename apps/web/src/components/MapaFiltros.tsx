import { Button, Box, HStack, Text } from '@chakra-ui/react'
import { Flame } from 'lucide-react'

interface CategoriaFiltroData {
  id: string
  nome: string
  icone: string
}

interface MapaFiltrosProps {
  categorias: CategoriaFiltroData[]
  statusFiltro: 'TODOS' | 'ABERTOS' | 'RESOLVIDOS'
  setStatusFiltro: (status: 'TODOS' | 'ABERTOS' | 'RESOLVIDOS') => void
  categoriaFiltro: string | null
  setCategoriaFiltro: (categoriaId: string | null) => void
  totalResultados: number
  exibirHeatmap: boolean
  setExibirHeatmap: (exibir: boolean) => void
}

const STATUS_CHIPS: { value: 'TODOS' | 'ABERTOS' | 'RESOLVIDOS'; label: string }[] = [
  { value: 'TODOS', label: 'Todos' },
  { value: 'ABERTOS', label: 'Abertos' },
  { value: 'RESOLVIDOS', label: 'Resolvidos' },
]

interface ChipFlutuanteProps {
  selecionado: boolean
  /** Cor do estado ativo (default: azul da marca) */
  corAtiva?: 'brand' | 'amber'
  onClick: () => void
  children: React.ReactNode
  leftIcon?: React.ReactElement
}

/**
 * Pill solta flutuando sobre o mapa (padrão Google Maps): cada chip é seu
 * próprio cartão branco com sombra; o ativo vira sólido na cor da ação.
 */
function ChipFlutuante({ selecionado, corAtiva = 'brand', onClick, children, leftIcon }: ChipFlutuanteProps) {
  const tom = corAtiva === 'amber' ? 'amber' : 'brand'
  return (
    <Button
      size="sm"
      minH="44px"
      minW="fit-content"
      px={4}
      flexShrink={0}
      borderRadius="full"
      fontSize="sm"
      fontWeight={600}
      variant="unstyled"
      display="inline-flex"
      alignItems="center"
      bg={selecionado ? `${tom}.500` : 'white'}
      color={selecionado ? 'white' : 'gray.700'}
      borderWidth="1px"
      borderColor={selecionado ? `${tom}.500` : 'gray.200'}
      shadow="md"
      transition="background-color 0.15s, color 0.15s"
      aria-pressed={selecionado}
      onClick={onClick}
      leftIcon={leftIcon}
      _active={{ transform: 'scale(0.97)' }}
    >
      {children}
    </Button>
  )
}

export function MapaFiltros({
  categorias,
  statusFiltro,
  setStatusFiltro,
  categoriaFiltro,
  setCategoriaFiltro,
  totalResultados,
  exibirHeatmap,
  setExibirHeatmap,
}: MapaFiltrosProps) {
  return (
    <Box
      data-testid="map-filter-rail"
      data-placement="floating"
      aria-label="Filtros do mapa"
      position="absolute"
      top="calc(env(safe-area-inset-top, 0px) + 68px)"
      left={0}
      right={0}
      zIndex="mapOverlay"
      pointerEvents="none"
    >
      <HStack
        as="nav"
        aria-label="Filtros do mapa"
        overflowX="auto"
        flexWrap="nowrap"
        spacing={2}
        px={3}
        py={2}
        maxW={{ base: '100%', md: '720px' }}
        mx="auto"
        pointerEvents="auto"
        sx={{
          '::-webkit-scrollbar': { display: 'none' },
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        }}
      >
        {STATUS_CHIPS.map(({ value, label }) => (
          <ChipFlutuante
            key={value}
            selecionado={statusFiltro === value}
            onClick={() => setStatusFiltro(value)}
          >
            {label}
          </ChipFlutuante>
        ))}

        {categorias.map((cat) => (
          <ChipFlutuante
            key={cat.id}
            selecionado={categoriaFiltro === cat.id}
            onClick={() => setCategoriaFiltro(categoriaFiltro === cat.id ? null : cat.id)}
          >
            {cat.icone} {cat.nome}
          </ChipFlutuante>
        ))}

        <ChipFlutuante
          selecionado={exibirHeatmap}
          corAtiva="amber"
          onClick={() => setExibirHeatmap(!exibirHeatmap)}
          leftIcon={<Flame size={16} />}
        >
          Calor
        </ChipFlutuante>

        {/* Contagem discreta de resultados do filtro atual */}
        <HStack
          as="span"
          spacing={1}
          flexShrink={0}
          minH="32px"
          px={3}
          borderRadius="full"
          bg="white"
          borderWidth="1px"
          borderColor="gray.200"
          shadow="md"
          fontSize="xs"
        >
          <Text as="span" fontWeight={700} color="gray.800">
            {totalResultados}
          </Text>
          <Text as="span" color="gray.600">
            no mapa
          </Text>
        </HStack>
      </HStack>
    </Box>
  )
}
