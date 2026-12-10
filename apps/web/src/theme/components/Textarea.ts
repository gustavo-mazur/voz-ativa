import { defineStyleConfig } from '@chakra-ui/react'

// Mesmo vocabulário visual dos Inputs (campo "urban"): fundo canvas,
// borda 1px, foco em brand com anel suave. Textarea cresce em altura,
// então minH acompanha o conteúdo em vez dos 52px fixos do input.
export const TextareaTheme = defineStyleConfig({
  variants: {
    urban: {
      bg: '#f9fafb',
      borderColor: '#d1d5db',
      borderWidth: '1px',
      borderRadius: 'control',
      color: '#1f2937',
      fontFamily: 'body',
      fontSize: '16px',
      px: '16px',
      py: '12px',
      _placeholder: { color: '#6b7280' },
      _hover: { borderColor: '#9ca3af' },
      _focus: {
        bg: 'white',
        borderColor: 'brand.500',
        borderWidth: '2px',
        boxShadow: '0 0 0 4px rgba(26, 86, 219, 0.1)',
      },
      _invalid: {
        bg: 'white',
        borderColor: '#e02424',
        borderWidth: '2px',
        boxShadow: '0 0 0 4px rgba(224, 36, 36, 0.1)',
      },
      _disabled: {
        bg: '#f3f4f6',
        borderColor: '#e5e7eb',
        cursor: 'not-allowed',
        opacity: 0.5,
      },
    },
  },
  defaultProps: {
    variant: 'urban',
  },
})
