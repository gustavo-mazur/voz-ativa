import { defineStyleConfig } from '@chakra-ui/react'

const urbanField = {
  bg: '#f9fafb',
  borderColor: '#d1d5db',
  borderWidth: '1px',
  borderRadius: 'control',
  color: '#1f2937',
  fontFamily: 'body',
  fontSize: '16px',
  minH: '52px',
  px: '16px',
  _placeholder: { color: '#6b7280' },
  _hover: { borderColor: '#9ca3af' },
  _focus: {
    bg: 'white',
    borderColor: 'brand.500',
    borderWidth: '2px',
    boxShadow: '0 0 0 4px rgba(26, 86, 219, 0.1)',
    zIndex: 1,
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
}

export const InputTheme = defineStyleConfig({
  baseStyle: {
    field: {
      fontFamily: 'body',
      color: 'gray.900',
      _placeholder: { color: 'gray.500' },
    },
  },
  variants: {
    outline: {
      field: urbanField,
    },
    urban: {
      field: urbanField,
    },
    filled: {
      field: {
        ...urbanField,
        bg: 'gray.100',
        borderColor: 'transparent',
        borderWidth: '2px',
        _hover: { bg: 'gray.200' },
        _focus: {
          bg: 'white',
          borderColor: 'brand.500',
          boxShadow: '0 0 0 4px rgba(26, 86, 219, 0.1)',
        },
      },
    },
  },
  sizes: {
    md: {
      field: { minH: '48px' },
    },
    lg: {
      field: { minH: '52px', fontSize: '16px' },
    },
  },
  defaultProps: {
    variant: 'urban',
    size: 'lg',
  },
})
