import { defineStyleConfig } from '@chakra-ui/react'

export const ButtonTheme = defineStyleConfig({
  baseStyle: {
    fontFamily: 'body',
    fontWeight: '600',
    borderRadius: 'control',
    minH: '52px',
    _focusVisible: {
      boxShadow: '0 0 0 4px rgba(26, 86, 219, 0.18)',
    },
    _disabled: {
      opacity: 0.6,
      cursor: 'not-allowed',
    },
  },
  sizes: {
    sm: { fontSize: 'sm', px: 4, minH: '40px' },
    md: { fontSize: 'md', px: 6, minH: '48px' },
    lg: { fontSize: 'md', px: 6, minH: '52px', lineHeight: '24px' },
  },
  variants: {
    solid: {
      bg: 'brand.500',
      color: 'white',
      _hover: { bg: 'brand.600', _disabled: { bg: 'brand.500' } },
      _active: { bg: 'brand.700' },
    },
    outline: {
      borderWidth: '2px',
      borderColor: 'brand.500',
      color: 'brand.500',
      bg: 'transparent',
      _hover: { bg: 'brand.50' },
      _active: { bg: 'brand.100' },
    },
    ghost: {
      color: 'brand.500',
      bg: 'transparent',
      _hover: { bg: 'brand.50' },
      _active: { bg: 'brand.100' },
    },
    danger: {
      bg: '#e02424',
      color: 'white',
      _hover: { bg: '#c81e1e' },
      _active: { bg: '#9b1c1c' },
    },
    whatsapp: {
      bg: '#25d366',
      color: 'white',
      _hover: { bg: '#20bd5a' },
      _active: { bg: '#1aa34a' },
    },
  },
  defaultProps: {
    variant: 'solid',
    size: 'md',
  },
})
