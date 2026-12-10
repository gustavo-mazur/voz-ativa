import { extendTheme } from '@chakra-ui/react'
import { colors } from './colors'
import { fonts, fontSizes, fontWeights, lineHeights } from './typography'
import { radii, shadows } from './spacing'
import { components } from './components/index'

export const theme = extendTheme({
  colors,
  fonts,
  fontSizes,
  fontWeights,
  lineHeights,
  radii,
  shadows,
  // Escala semântica de profundidade. Toda abaixo do overlay (1300) e modal (1400)
  // do Chakra para que diálogos e toasts sempre cubram a navegação e o FAB.
  zIndices: {
    mapOverlay: 1000, // contador / trilho de filtros sobre o mapa
    mapHeader: 1100, // header flutuante (login/perfil) sobre o mapa
    nav: 1200, // barra de navegação inferior
    fab: 1250, // botão de ação flutuante (acima da nav, abaixo de overlays/modais)
    splash: 1300, // tela de boot — cobre até o FAB, nunca compartilha o tier dele
  },
  components,
  styles: {
    global: {
      body: {
        fontFamily: 'body',
        // Canvas Gray do design system: páginas de conteúdo são cinza com
        // cards brancos por cima (padrão de app). Telas que precisam de
        // fundo branco (auth) declaram o próprio bg.
        bg: 'gray.50',
        color: 'gray.900',
      },
    },
  },
})
