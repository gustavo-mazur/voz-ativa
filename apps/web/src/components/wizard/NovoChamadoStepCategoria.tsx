import { Alert, AlertIcon, Box, FormControl, FormErrorMessage, Grid, HStack, Spinner, Text } from '@chakra-ui/react'

interface Categoria {
  id: string
  icone: string
  nome: string
}

export interface NovoChamadoStepCategoriaProps {
  categorias: Categoria[] | null | undefined
  categoriasError: Error | null
  loadingAuth: boolean
  loadingCategorias: boolean
  categoriaSelecionada: string | null
  categoriaError: string | null
  onSelecionarCategoria: (id: string) => void
}

export function NovoChamadoStepCategoria({
  categorias,
  categoriasError,
  loadingAuth,
  loadingCategorias,
  categoriaSelecionada,
  categoriaError,
  onSelecionarCategoria,
}: NovoChamadoStepCategoriaProps) {
  return (
    <FormControl isInvalid={!!categoriaError} aria-label="Selecione a categoria">
      {loadingAuth || loadingCategorias ? (
        <HStack justify="center" py={4}>
          <Spinner color="brand.500" />
          <Text color="gray.600">Carregando categorias…</Text>
        </HStack>
      ) : categoriasError ? (
        <Alert status="error" borderRadius="md">
          <AlertIcon />
          Não foi possível carregar as categorias.
        </Alert>
      ) : (categorias ?? []).length === 0 ? (
        <Alert status="warning" borderRadius="md">
          <AlertIcon />
          Nenhuma categoria disponível para seu município.
        </Alert>
      ) : (
        <Grid templateColumns="repeat(2, 1fr)" gap={3}>
          {(categorias ?? []).map((cat) => {
            const isSelected = categoriaSelecionada === cat.id
            return (
              <Box
                as="button"
                type="button"
                key={cat.id}
                onClick={() => onSelecionarCategoria(cat.id)}
                aria-pressed={isSelected}
                p={4}
                minH="96px"
                borderRadius="card"
                border="2px solid"
                borderColor={isSelected ? 'brand.500' : 'gray.200'}
                bg={isSelected ? 'brand.50' : 'white'}
                textAlign="center"
                transition="all 0.2s"
                _hover={{ borderColor: 'brand.300', bg: 'gray.50' }}
                _active={{ transform: 'scale(0.98)' }}
                _focusVisible={{ boxShadow: 'outline', borderColor: 'brand.500' }}
                shadow="sm"
                w="100%"
                display="flex"
                flexDirection="column"
                alignItems="center"
                justifyContent="center"
              >
                <Text fontSize="2xl" mb={1.5} aria-hidden>
                  {cat.icone}
                </Text>
                <Text fontSize="sm" fontWeight={600} lineHeight="1.25" color={isSelected ? 'brand.800' : 'gray.700'}>
                  {cat.nome}
                </Text>
              </Box>
            )
          })}
        </Grid>
      )}
      {categoriaError && <FormErrorMessage>{categoriaError}</FormErrorMessage>}
    </FormControl>
  )
}
