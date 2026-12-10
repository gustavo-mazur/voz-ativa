import { FormControl, FormErrorMessage, FormLabel, Input, VStack, Text } from '@chakra-ui/react'
import type { UseFormRegister, FieldErrors } from 'react-hook-form'
import type { IdentidadeData } from '@/hooks/useCadastroWizard'
import { formatarTelefoneBrasil } from '@/lib/schemas/auth'

interface CadastroStepIdentidadeProps {
  register: UseFormRegister<IdentidadeData>
  errors: FieldErrors<IdentidadeData>
}

/** Passo 2 — Nickname + Telefone WhatsApp. Perfil social do cidadão no município. */
export function CadastroStepIdentidade({ register, errors }: CadastroStepIdentidadeProps) {
  return (
    <VStack spacing={5} align="stretch">
      <FormControl isInvalid={!!errors.nickname} isRequired>
        <FormLabel htmlFor="nickname">Como você quer ser chamado?</FormLabel>
        <Input
          id="nickname"
          type="text"
          autoComplete="username"
          placeholder="seunome123"
          autoCapitalize="none"
          {...register('nickname')}
        />
        <FormErrorMessage>{errors.nickname?.message}</FormErrorMessage>
      </FormControl>

      <FormControl isInvalid={!!errors.telefone} isRequired>
        <FormLabel htmlFor="telefone">Telefone (WhatsApp)</FormLabel>
        <Input
          id="telefone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+55 45 99911-0001"
          {...register('telefone', { setValueAs: (v) => (v ? formatarTelefoneBrasil(String(v)) : v) })}
        />
        <FormErrorMessage>{errors.telefone?.message}</FormErrorMessage>
        <Text fontSize="xs" color="gray.500" mt={1}>
          Usamos seu WhatsApp apenas para avisar você sobre atualizações dos seus chamados.
        </Text>
      </FormControl>
    </VStack>
  )
}