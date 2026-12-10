import { useCallback, useState } from 'react'
import { env } from '@/env'
import { isRecord } from '@/lib/guards'
import { compressImage } from '@/lib/image-compression'

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024 // 10MB
const ALLOWED_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
]

export interface UsePhotoUploadReturn {
  upload: (file: File) => Promise<{ secureUrl: string; publicId: string }>
  uploading: boolean
  error: string | null
}

// Tipo da resposta da API do Cloudinary — apenas os campos que usamos
interface CloudinaryUploadResponse {
  secure_url: string
  public_id: string
}

// Type guard para a resposta do Cloudinary — não confiar em dado externo sem validação
function isCloudinaryResponse(
  value: unknown,
): value is CloudinaryUploadResponse {
  if (!isRecord(value)) return false
  return (
    typeof value['secure_url'] === 'string' &&
    value['secure_url'].startsWith('https://res.cloudinary.com/') &&
    typeof value['public_id'] === 'string'
  )
}

export function usePhotoUpload(): UsePhotoUploadReturn {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const upload = useCallback(async (file: File): Promise<{ secureUrl: string; publicId: string }> => {
    setError(null)

    // Validação client-side antes de qualquer chamada de rede
    if (!ALLOWED_TYPES.includes(file.type)) {
      const msg = 'Apenas imagens são aceitas.'
      setError(msg)
      throw new Error(msg)
    }

    // Comprime antes de validar tamanho e de qualquer rede: a foto trafega
    // 3x (blur YOLO ida/volta + Cloudinary), então reduzir aqui é o maior
    // ganho em conexão lenta
    const compressed = await compressImage(file)

    if (compressed.size > MAX_FILE_SIZE_BYTES) {
      const msg = 'Foto muito grande. Máximo 10MB.'
      setError(msg)
      throw new Error(msg)
    }

    setUploading(true)

    try {
      // 1. Processar a imagem no microsservico YOLO (blur de rostos).
      //    A URL vem de NEXT_PUBLIC_YOLO_API_URL; sem ela, pula o blur.
      let finalFile = compressed
      const yoloApiUrl = env.NEXT_PUBLIC_YOLO_API_URL
      if (yoloApiUrl) {
        const blurFd = new FormData()
        blurFd.append('file', compressed)

        const blurResponse = await fetch(`${yoloApiUrl}/blur`, {
          method: 'POST',
          body: blurFd,
        }).catch(() => null)

        // Privacidade: se o blur falhar (API fora do ar, 502, etc.), NAO subimos
        // a foto original sem borrar. Abortamos e pedimos pro usuario tentar de
        // novo — e melhor falhar o envio do que vazar um rosto sem blur.
        if (!blurResponse || !blurResponse.ok) {
          const msg =
            'Nao foi possivel borrar o rosto na foto agora. Tente novamente em instantes.'
          setError(msg)
          throw new Error(msg)
        }

        const blurredBlob = await blurResponse.blob()
        finalFile = new File([blurredBlob], compressed.name || 'image.jpg', { type: 'image/jpeg' })
      }

      // 2. Upload para o Cloudinary
      const formData = new FormData()
      formData.append('file', finalFile)
      formData.append('upload_preset', env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET)
      formData.append('folder', 'chamados')

      // fallow-ignore-next-line
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
        { method: 'POST', body: formData },
      )

      if (!response.ok) {
        throw new Error(`Cloudinary retornou erro ${response.status}`)
      }

      // Valida a resposta antes de usar — dado externo não é confiável
      const json: unknown = await response.json()
      if (!isCloudinaryResponse(json)) {
        throw new Error('Resposta inesperada do Cloudinary.')
      }

      return { secureUrl: json.secure_url, publicId: json.public_id }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Falha no upload da foto.'
      setError(msg)
      throw err
    } finally {
      setUploading(false)
    }
  }, [])

  return { upload, uploading, error }
}
