import { Alert, AlertIcon, FormControl, FormErrorMessage, FormLabel, Input } from '@chakra-ui/react'
import type { UseFormRegister, FieldErrors } from 'react-hook-form'

export function AuthErrorAlert({ error }: { error: string | null }) {
  if (!error) return null
  return (
    <Alert status="error" borderRadius="control">
      <AlertIcon />
      {error}
    </Alert>
  )
}

interface AuthEmailFieldProps {
  register: UseFormRegister<any>
  errors: FieldErrors<any>
}

export function AuthEmailField({ register, errors }: AuthEmailFieldProps) {
  return (
    <FormControl isInvalid={!!errors.email} isRequired>
      <FormLabel htmlFor="email">E-mail</FormLabel>
      <Input id="email" type="email" autoComplete="email" placeholder="seu@email.com" {...register('email')} />
      <FormErrorMessage>{errors.email?.message as string}</FormErrorMessage>
    </FormControl>
  )
}

interface AuthPasswordFieldProps {
  register: UseFormRegister<any>
  errors: FieldErrors<any>
  id?: string
  label?: string
  placeholder?: string
  autoComplete?: string
}

export function AuthPasswordField({
  register,
  errors,
  id = 'senha',
  label = 'Senha',
  placeholder = 'Sua senha',
  autoComplete = 'current-password',
}: AuthPasswordFieldProps) {
  return (
    <FormControl isInvalid={!!errors[id]} isRequired>
      <FormLabel htmlFor={id}>{label}</FormLabel>
      <Input id={id} type="password" autoComplete={autoComplete} placeholder={placeholder} {...register(id)} />
      <FormErrorMessage>{errors[id]?.message as string}</FormErrorMessage>
    </FormControl>
  )
}
