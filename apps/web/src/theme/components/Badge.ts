import { defineStyleConfig } from '@chakra-ui/react'

export const BadgeTheme = defineStyleConfig({
  baseStyle: {
    fontFamily: 'body',
    fontWeight: '600',
    borderRadius: 'sm',
    px: 2,
    py: 0.5,
    fontSize: 'xs',
    textTransform: 'uppercase',
    letterSpacing: 'wider',
    lineHeight: 'shorter',
  },
  variants: {
    solid: {
      bg: 'brand.500',
      color: 'white',
    },
    pending: {
      bg: 'amber.100',
      color: 'amber.800',
    },
    resolved: {
      bg: 'green.100',
      color: 'green.800',
    },
    urgent: {
      bg: 'red.100',
      color: 'red.800',
    },
    subtle: {
      bg: 'gray.100',
      color: 'gray.700',
    },
  },
  defaultProps: {
    variant: 'subtle',
  },
})
