import { useState } from 'react'
import { useToast } from '@chakra-ui/react'
import { validarRequisitosChamado, type NovoChamadoFormData } from '@/lib/chamado'
import { enviarChamado } from '@/lib/chamado-envio'
import { salvarPendente, OutboxCheioError } from '@/lib/outbox'
import type { WizardStep } from './useNovoChamadoNavigation'

/** Verifica se o erro indica falta de conexão (TypeError do fetch ou queda de rede) */
function isErroDeRede(err: unknown): boolean {
  if (!navigator.onLine) return true
  return err instanceof TypeError && /fetch|network/i.test(err.message)
}

export function useNovoChamadoSubmit({
  user,
  perfil,
  fotoParaUsar,
  categoriaSelecionada,
  latParaUsar,
  lngParaUsar,
  setStep,
  setCategoriaError,
  setStepError,
  upload,
}: {
  user: any
  perfil: any
  fotoParaUsar: File | null
  categoriaSelecionada: string | null
  latParaUsar: number | null
  lngParaUsar: number | null
  setStep: (step: WizardStep) => void
  setCategoriaError: (err: string | null) => void
  setStepError: (err: string | null) => void
  upload: (f: File) => Promise<{ secureUrl: string; publicId: string }>
}) {
  const toast = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [protocoloGerado, setProtocoloGerado] = useState<string | null>(null)
  const [pendente, setPendente] = useState(false)

  const onSubmit = async (data: NovoChamadoFormData) => {
    const requisitoError = validarRequisitosChamado({
      temFoto: !!fotoParaUsar,
      categoriaId: categoriaSelecionada,
      lat: latParaUsar,
      lng: lngParaUsar,
    })

    if (requisitoError) {
      if (!fotoParaUsar) setStep('foto')
      else if (!categoriaSelecionada) {
        setCategoriaError(requisitoError)
        setStep('categoria')
      } else setStep('detalhes')
      setStepError(requisitoError)
      return
    }
    if (!user) {
      toast({ title: 'Faça login para enviar o chamado', status: 'warning', duration: 3000 })
      return
    }
    if (!perfil) {
      toast({ title: 'Perfil ainda não carregado', description: 'Aguarde alguns segundos e tente novamente.', status: 'warning', duration: 4000 })
      return
    }
    if (!fotoParaUsar || latParaUsar === null || lngParaUsar === null) return

    // Offline antes de tentar: salva direto no outbox
    if (!navigator.onLine) {
      await salvarPendente({
        foto: fotoParaUsar,
        dados: {
          categoriaId: categoriaSelecionada!,
          titulo: data.titulo,
          descricao: data.descricao ?? null,
          endereco: data.endereco?.trim() || null,
          lat: latParaUsar,
          lng: lngParaUsar,
        },
      }).then(() => {
        setPendente(true)
        setStep('sucesso')
      }).catch((err) => {
        if (err instanceof OutboxCheioError) {
          toast({
            title: 'Limite de chamados pendentes atingido',
            description: 'Aguarde o envio dos chamados salvos antes de criar novos.',
            status: 'warning',
            duration: 5000,
            isClosable: true,
          })
        } else {
          toast({
            title: 'Erro ao salvar chamado offline',
            description: err instanceof Error ? err.message : 'Tente novamente.',
            status: 'error',
            duration: 5000,
            isClosable: true,
          })
        }
      })
      return
    }

    setSubmitting(true)
    try {
      const { protocolo } = await enviarChamado({
        foto: fotoParaUsar,
        dados: {
          categoriaId: categoriaSelecionada!,
          titulo: data.titulo,
          descricao: data.descricao ?? null,
          endereco: data.endereco?.trim() || null,
          lat: latParaUsar,
          lng: lngParaUsar,
        },
        upload,
        userId: user.id,
        municipioId: perfil.municipio_id,
      })

      setProtocoloGerado(protocolo)
      setStep('sucesso')
    } catch (err) {
      // Conexão caiu no meio do envio → salvar no outbox
      if (isErroDeRede(err)) {
        try {
          await salvarPendente({
            foto: fotoParaUsar,
            dados: {
              categoriaId: categoriaSelecionada!,
              titulo: data.titulo,
              descricao: data.descricao ?? null,
              endereco: data.endereco?.trim() || null,
              lat: latParaUsar,
              lng: lngParaUsar,
            },
          })
          setPendente(true)
          setStep('sucesso')
        } catch (outboxErr) {
          if (outboxErr instanceof OutboxCheioError) {
            toast({
              title: 'Limite de chamados pendentes atingido',
              description: 'Aguarde o envio dos chamados salvos antes de criar novos.',
              status: 'warning',
              duration: 5000,
              isClosable: true,
            })
          } else {
            toast({
              title: 'Erro ao salvar chamado',
              description: 'Sem conexão e não foi possível salvar localmente.',
              status: 'error',
              duration: 6000,
              isClosable: true,
            })
          }
        }
      } else {
        toast({ title: 'Erro ao enviar chamado', description: err instanceof Error ? err.message : 'Tente novamente.', status: 'error', duration: 6000, isClosable: true })
      }
    } finally {
      setSubmitting(false)
    }
  }

  return { submitting, protocoloGerado, pendente, onSubmit }
}
