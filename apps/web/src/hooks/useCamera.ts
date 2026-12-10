import { useCallback, useEffect, useRef, useState } from 'react'

export interface UseCameraReturn {
  videoRef: React.RefObject<HTMLVideoElement>
  capturedFile: File | null
  capturedPreview: string | null
  startCamera: () => Promise<void>
  capturePhoto: () => void
  retakePhoto: () => void
  stopCamera: () => void
  error: string | null
  // false no SSR e em navegadores sem getUserMedia — aciona fallback de input file
  supported: boolean
}

export function useCamera(): UseCameraReturn {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const previewRef = useRef<string | null>(null)
  // Cada startCamera incrementa a sequência; um getUserMedia que resolve
  // depois de superado (stop/start mais novo/unmount) descarta o próprio stream
  const startSeqRef = useRef(0)
  const disposedRef = useRef(false)
  // Stream estava ativo quando a aba foi pra segundo plano — religa ao voltar
  const resumeOnVisibleRef = useRef(false)
  const [capturedFile, setCapturedFile] = useState<File | null>(null)
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Começa como false (SSR-safe) — atualizado no useEffect (client-only)
  const [supported, setSupported] = useState(false)

  // Detecta suporte apenas no client-side para evitar hydration mismatch
  useEffect(() => {
    setSupported(
      typeof navigator !== 'undefined' &&
        !!navigator.mediaDevices?.getUserMedia,
    )
  }, [])

  const stopCamera = useCallback(() => {
    // Invalida qualquer getUserMedia ainda pendente
    startSeqRef.current++
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  const startCamera = useCallback(async () => {
    setError(null)
    setCapturedFile(null)
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current)
      previewRef.current = null
    }
    setCapturedPreview(null)

    if (!supported) {
      setError('Câmera não disponível neste navegador.')
      return
    }

    const seq = ++startSeqRef.current
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }, // câmera traseira preferida
        audio: false,
      })
      // Chegou tarde (hook desmontado, stopCamera ou um startCamera mais novo):
      // descarta este stream na hora, senão a câmera fica ligada sem dono
      if (disposedRef.current || seq !== startSeqRef.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      // Nunca sobrescreve um stream ativo sem pará-lo antes
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
      }
      streamRef.current = stream

      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        setError('Permissão de câmera negada. Ative nas configurações.')
      } else {
        setError('Não foi possível acessar a câmera.')
      }
    }
  }, [supported])

  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !streamRef.current) return

    const video = videoRef.current
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.drawImage(video, 0, 0)

    canvas.toBlob(
      (blob) => {
        if (!blob) return
        const timestamp = Date.now()
        const file = new File([blob], `chamado-${timestamp}.jpg`, {
          type: 'image/jpeg',
        })
        const preview = URL.createObjectURL(blob)

        previewRef.current = preview
        setCapturedFile(file)
        setCapturedPreview(preview)
        stopCamera() // Para o stream após capturar
      },
      'image/jpeg',
      0.9,
    )
  }, [stopCamera])

  const retakePhoto = useCallback(() => {
    // Revoga a URL do preview para liberar memória
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current)
      previewRef.current = null
    }
    setCapturedFile(null)
    setCapturedPreview(null)
    void startCamera()
  }, [startCamera])

  // Privacidade: desliga a câmera quando a aba vai pra segundo plano
  // (troca de app, bloqueio de tela) e religa quando o usuário volta
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (streamRef.current) {
          resumeOnVisibleRef.current = true
          stopCamera()
        }
      } else if (resumeOnVisibleRef.current) {
        resumeOnVisibleRef.current = false
        void startCamera()
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () =>
      document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [startCamera, stopCamera])

  // Cleanup: para a câmera e revoga URLs ao desmontar
  useEffect(() => {
    disposedRef.current = false
    return () => {
      disposedRef.current = true
      stopCamera()
      if (previewRef.current) {
        URL.revokeObjectURL(previewRef.current)
        previewRef.current = null
      }
    }
  }, [stopCamera])

  return {
    videoRef,
    capturedFile,
    capturedPreview,
    startCamera,
    capturePhoto,
    retakePhoto,
    stopCamera,
    error,
    supported,
  }
}
