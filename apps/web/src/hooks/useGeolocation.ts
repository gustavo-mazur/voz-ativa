import { useCallback, useEffect, useRef, useState } from 'react'

export interface GeolocationState {
  lat: number | null
  lng: number | null
  error: string | null
  loading: boolean
}

export interface UseGeolocationReturn extends GeolocationState {
  refetch: () => void
}

const GEO_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  timeout: 10_000,
  maximumAge: 0,
}

function mapGeolocationError(error: GeolocationPositionError): string {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return 'Permissão de localização negada. Ative nas configurações do celular.'
    case error.POSITION_UNAVAILABLE:
      return 'Localização indisponível no momento. Tente novamente.'
    case error.TIMEOUT:
      return 'Não foi possível obter sua localização. Tente novamente.'
    default:
      return 'Erro desconhecido ao obter localização.'
  }
}

export function useGeolocation(): UseGeolocationReturn {
  const [state, setState] = useState<GeolocationState>({
    lat: null,
    lng: null,
    error: null,
    loading: true,
  })

  // watchId armazenado em ref para não causar re-renders e permitir cleanup
  const watchIdRef = useRef<number | null>(null)

  const startWatch = useCallback(() => {
    if (!navigator.geolocation) {
      setState({
        lat: null,
        lng: null,
        error: 'Geolocalização não suportada neste navegador.',
        loading: false,
      })
      return
    }

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }

    setState((prev) => ({ ...prev, loading: true, error: null }))

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        setState({
          lat: parseFloat(position.coords.latitude.toFixed(6)),
          lng: parseFloat(position.coords.longitude.toFixed(6)),
          error: null,
          loading: false,
        })
      },
      (error) => {
        setState({
          lat: null,
          lng: null,
          error: mapGeolocationError(error),
          loading: false,
        })
      },
      GEO_OPTIONS,
    )
  }, [])

  useEffect(() => {
    startWatch()

    // Cleanup: libera o watchPosition ao desmontar o componente
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current)
        watchIdRef.current = null
      }
    }
  }, [startWatch])

  return { ...state, refetch: startWatch }
}
