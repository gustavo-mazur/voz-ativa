import { defineStyleConfig } from '@chakra-ui/react'

// Rótulo padrão de formulário: uma única voz em todas as telas
// (antes cada tela definia fontWeight/color por conta própria).
export const FormLabelTheme = defineStyleConfig({
  baseStyle: {
    fontSize: 'sm',
    fontWeight: 600,
    color: 'gray.700',
    mb: 2,
  },
})
