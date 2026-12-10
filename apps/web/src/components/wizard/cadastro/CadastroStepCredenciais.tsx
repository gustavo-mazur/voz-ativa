import { FormControl, FormErrorMessage, FormLabel, Input, VStack } from '@chakra-ui/react'
import type { UseFormRegister, FieldErrors } from 'react-hook-form'
import type { CredenciaisData } from '@/hooks/useCadastroWizard'

interface CadastroStepCredenciaisProps {
  register: UseFormRegister<CredenciaisData>
  errors: FieldErrors<CredenciaisData>
}

/** Passo 1 — E-mail + senha + confirmação. O cidadão começa pela auth-core. */
export function CadastroStepCredenciais({ register, errors }: CadastroStepCredenciaisProps) {
  return (
    <VStack spacing={5} align="stretch">
      <FormControl isInvalid={!!errors.email} isRequired>
        <FormLabel htmlFor="email">E-mail</FormLabel>
        <Input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="seu@email.com"
          {...register('email')}
        />
        <FormErrorMessage>{errors.email?.message}</FormErrorMessage>
      </FormControl>

      <FormControl isInvalid={!!errors.senha} isRequired>
        <FormLabel htmlFor="senha">Senha</FormLabel>
        <Input
          id="senha"
          type="password"
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
          {...register('senha')}
        />
        <FormErrorMessage>{errors.senha?.message}</FormErrorMessage>
      </FormControl>

      <FormControl isInvalid={!!errors.confirmarSenha} isRequired>
        <FormLabel htmlFor="confirmarSenha">Confirmar senha</FormLabel>
        <Input
          id="confirmarSenha"
          type="password"
          autoComplete="new-password"
          placeholder="Repita sua senha"
          {...register('confirmarSenha')}
        />
        <FormErrorMessage>{errors.confirmarSenha?.message}</FormErrorMessage>
      </FormControl>
    </VStack>
  )
}