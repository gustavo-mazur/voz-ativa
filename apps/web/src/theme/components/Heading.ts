import { defineStyleConfig } from '@chakra-ui/react'

// Escala fixa de display (register product): rem, ~1.2 de razão, ascendente.
// Caráter "marcante" vem de peso 800 + tracking negativo nos tamanhos grandes —
// não de uma fonte exótica. Geist Sans (variável 100–900) carrega tudo.
// Tamanhos pequenos mantêm peso 700 e tracking quase neutro para não "gritar".
export const HeadingTheme = defineStyleConfig({
  baseStyle: {
    fontFamily: 'heading',
    fontWeight: 700,
    color: 'gray.900',
    letterSpacing: '-0.01em',
    lineHeight: 1.2,
    textWrap: 'balance', // quebras de linha equilibradas em títulos curtos
  },
  sizes: {
    xs: { fontSize: '1rem', fontWeight: 700, letterSpacing: '-0.006em', lineHeight: 1.35 },
    sm: { fontSize: '1.125rem', fontWeight: 700, letterSpacing: '-0.01em', lineHeight: 1.3 },
    md: { fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.014em', lineHeight: 1.25 },
    lg: { fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.18 },
    xl: { fontSize: '1.875rem', fontWeight: 800, letterSpacing: '-0.022em', lineHeight: 1.12 },
    '2xl': { fontSize: '2.25rem', fontWeight: 800, letterSpacing: '-0.024em', lineHeight: 1.08 },
    '3xl': { fontSize: '2.75rem', fontWeight: 800, letterSpacing: '-0.026em', lineHeight: 1.05 },
    '4xl': { fontSize: '3.25rem', fontWeight: 800, letterSpacing: '-0.028em', lineHeight: 1.02 },
  },
  defaultProps: {
    size: 'lg',
  },
})
