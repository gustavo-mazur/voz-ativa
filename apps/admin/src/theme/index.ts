import { extendTheme } from '@chakra-ui/react'

/**
 * Tema do painel administrativo — alinhado ao design system do Figma
 * (brand blue #1A56DB, Inter + JetBrains Mono, radius 4/8/12/16).
 */
const brand = {
  50: '#EBF2FF',
  100: '#C7D9FD',
  200: '#A0BFFC',
  300: '#76A4FA',
  400: '#4D89F8',
  500: '#1A56DB',
  600: '#1545B8',
  700: '#103594',
  800: '#0B2571',
  900: '#061550',
}

export const theme = extendTheme({
  colors: {
    brand,
    // `colorScheme="blue"` em todo o app passa a usar a paleta da marca
    blue: brand,
    // Tinta institucional da sidebar (azul-marinho profundo)
    ink: {
      900: '#080D1D',
      800: '#0C1430',
      700: '#13204A',
      600: '#1B2C5E',
    },
    gray: {
      50: '#F9FAFB',
      100: '#F3F4F6',
      200: '#E5E7EB',
      300: '#D1D5DB',
      400: '#9CA3AF',
      500: '#6B7280',
      600: '#4B5563',
      700: '#374151',
      800: '#1F2937',
      900: '#111827',
    },
    green: {
      50: '#F0FDF4',
      100: '#DCFCE7',
      200: '#BBF7D0',
      300: '#86EFAC',
      400: '#4ADE80',
      500: '#22C55E',
      600: '#16A34A',
      700: '#15803D',
      800: '#166534',
      900: '#14532D',
    },
    amber: {
      50: '#FFFBEB',
      100: '#FEF3C7',
      200: '#FDE68A',
      300: '#FCD34D',
      400: '#FBBF24',
      500: '#F59E0B',
      600: '#D97706',
      700: '#B45309',
      800: '#92400E',
      900: '#78350F',
    },
    red: {
      50: '#FFF1F2',
      100: '#FFE4E6',
      200: '#FECDD3',
      300: '#FDA4AF',
      400: '#FB7185',
      500: '#F43F5E',
      600: '#E11D48',
      700: '#BE123C',
      800: '#9F1239',
      900: '#881337',
    },
  },
  fonts: {
    heading: `'Inter', 'Segoe UI', system-ui, sans-serif`,
    body: `'Inter', 'Segoe UI', system-ui, sans-serif`,
    mono: `'JetBrains Mono', 'SFMono-Regular', Menlo, Consolas, monospace`,
  },
  // Mesmo vocabulário de radius do design system do app do cidadão (DESIGN.md):
  // nomeado por papel, não por pixel, pra ficar consistente entre os dois apps.
  radii: {
    control: '10px',
    card: '16px',
  },
  shadows: {
    card: '0 1px 2px rgba(13, 21, 48, 0.04), 0 1px 3px rgba(13, 21, 48, 0.07)',
    cardHover: '0 4px 8px rgba(13, 21, 48, 0.06), 0 12px 28px rgba(13, 21, 48, 0.12)',
    outline: '0 0 0 3px rgba(26, 86, 219, 0.35)',
  },
  components: {
    Button: {
      baseStyle: {
        fontWeight: 600,
        borderRadius: 'lg',
        letterSpacing: '-0.005em',
      },
    },
    Heading: {
      baseStyle: {
        letterSpacing: '-0.015em',
      },
    },
    Badge: {
      baseStyle: {
        borderRadius: 'md',
        fontWeight: 600,
        px: 2,
        textTransform: 'none',
      },
    },
  },
  styles: {
    global: {
      body: {
        bg: '#F4F6FA',
        color: 'gray.800',
      },
    },
  },
})
