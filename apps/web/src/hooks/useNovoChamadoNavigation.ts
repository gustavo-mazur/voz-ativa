import { useState } from 'react'
import type { UseFormTrigger, UseFormWatch } from 'react-hook-form'
import type { NovoChamadoFormData } from '@/lib/chamado'
import { geocodeAddress } from '@/lib/geocoding'
import { useMunicipioConfig } from '@/hooks/useMunicipioConfig'

export type WizardStep = 'foto' | 'categoria' | 'detalhes' | 'confirmar' | 'sucesso'

export function useNovoChamadoNavigation({
  trigger,
  watch,
  fotoParaUsar,
  categoriaSelecionada,
  categoriasError,
  setCategoriaError,
  latParaUsar,
  lngParaUsar,
  setGeocoding,
  setResolvedCoords,
}: {
  trigger: UseFormTrigger<NovoChamadoFormData>
  watch: UseFormWatch<NovoChamadoFormData>
  fotoParaUsar: File | null
  categoriaSelecionada: string | null
  categoriasError: Error | null
  setCategoriaError: (err: string | null) => void
  latParaUsar: number | null
  lngParaUsar: number | null
  setGeocoding: (val: boolean) => void
  setResolvedCoords: (coords: { lat: number; lng: number } | null) => void
}) {
  const [step, setStep] = useState<WizardStep>('foto')
  const [stepError, setStepError] = useState<string | null>(null)
  const municipio = useMunicipioConfig()

  const goBack = () => {
    setStepError(null)
    if (step === 'categoria') setStep('foto')
    if (step === 'detalhes') setStep('categoria')
    if (step === 'confirmar') setStep('detalhes')
  }

  const goNext = async () => {
    setStepError(null)
    if (step === 'foto') {
      if (!fotoParaUsar) {
        setStepError('Adicione uma foto do problema para continuar.')
        return
      }
      setStep('categoria')
      return
    }

    if (step === 'categoria') {
      if (categoriasError) return
      if (!categoriaSelecionada) {
        setCategoriaError('Selecione uma categoria')
        return
      }
      setStep('detalhes')
      return
    }

    if (step === 'detalhes') {
      const valid = await trigger(['titulo', 'descricao', 'endereco'])
      if (!valid) return

      let currentLat = latParaUsar
      let currentLng = lngParaUsar
      const enderecoValue = watch('endereco')

      if ((currentLat === null || currentLng === null) && enderecoValue?.trim()) {
        setGeocoding(true)
        const coords = await geocodeAddress(enderecoValue, {
          nome: municipio?.nome ?? '',
          estado: municipio?.estado ?? 'PR',
        })
        if (coords) {
          setResolvedCoords(coords)
          currentLat = coords.lat
          currentLng = coords.lng
        } else {
          setStepError('Não conseguimos localizar o endereço. Verifique e tente novamente.')
          setGeocoding(false)
          return
        }
        setGeocoding(false)
      }

      if (currentLat === null || currentLng === null) {
        setStepError('Informe a localização do chamado para continuar.')
        return
      }
      setStep('confirmar')
      return
    }
  }

  return { step, setStep, stepError, setStepError, goBack, goNext }
}
