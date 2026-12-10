import { useState } from 'react'
import { useForm, FieldValues } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ZodType } from 'zod'

export interface UseAuthFormProps<T extends FieldValues> {
  schema: ZodType<any, any, any>
  onSubmit: (data: T, setFormError: (msg: string | null) => void, setMessage: (msg: string | null) => void) => Promise<void>
}

export function useAuthForm<T extends FieldValues>({ schema, onSubmit }: UseAuthFormProps<T>) {
  const [formError, setFormError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const form = useForm<T>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
  })

  const handleSubmit = form.handleSubmit(async (data) => {
    setFormError(null)
    setMessage(null)
    await onSubmit(data, setFormError, setMessage)
  })

  return {
    ...form,
    formError,
    setFormError,
    message,
    setMessage,
    handleSubmit,
  }
}
