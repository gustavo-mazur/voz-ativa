import NextLink from 'next/link'
import { Checkbox, FormControl, FormErrorMessage, Link, Text, Box } from '@chakra-ui/react'
import type { UseFormRegister, FieldErrors } from 'react-hook-form'
import type { ConsentimentoData } from '@/hooks/useCadastroWizard'

interface CadastroStepConsentimentoProps {
  register: UseFormRegister<ConsentimentoData>
  errors: FieldErrors<ConsentimentoData>
}

/** Passo 3 — Consentimento LGPD. 'você concorda com o que faremos com seus dados.' */
export function CadastroStepConsentimento({ register, errors }: CadastroStepConsentimentoProps) {
  return (
    <Box>
      <FormControl isInvalid={!!errors.consentimentoLgpd}>
        <Checkbox
          id="consentimentoLgpd"
          spacing={3}
          alignItems="flex-start"
          colorScheme="brand"
          size="md"
          {...register('consentimentoLgpd')}
        >
          <Text fontSize="sm" lineHeight="1.5">
            Li e concordo com os{' '}
            <Link as={NextLink} href="/termos" color="brand.500" fontWeight="600">
              termos de uso e política de privacidade
            </Link>
            . Autorizo o município a usar meu e-mail, telefone e nickname apenas
            para gerenciar e responder meus chamados, conforme a LGPD (Lei 13.709/2018).
          </Text>
        </Checkbox>
        <FormErrorMessage>{errors.consentimentoLgpd?.message}</FormErrorMessage>
      </FormControl>
    </Box>
  )
}