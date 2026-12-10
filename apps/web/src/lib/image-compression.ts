/**
 * Comprime uma foto no cliente antes do upload: redimensiona para no máximo
 * MAX_DIMENSION no lado maior e reencoda como JPEG. Numa conexão lenta isso
 * corta o tráfego em ~10x (a foto trafega 3x: sobe pro blur YOLO, desce
 * borrada e sobe pro Cloudinary).
 *
 * Falha de forma segura: qualquer erro (ex.: HEIC que o navegador não
 * decodifica) devolve o arquivo original e o fluxo segue como antes.
 */

const MAX_DIMENSION = 1600
const JPEG_QUALITY = 0.8
// Abaixo disso não vale a pena reencodar — já é leve o suficiente
const SKIP_BELOW_BYTES = 400 * 1024

export async function compressImage(file: File): Promise<File> {
  // GIF pode ser animado; reencodar pra JPEG destruiria a animação
  if (file.type === 'image/gif') return file
  if (file.size <= SKIP_BELOW_BYTES) return file

  try {
    const bitmap = await createImageBitmap(file)
    try {
      const scale = Math.min(
        1,
        MAX_DIMENSION / Math.max(bitmap.width, bitmap.height),
      )
      const width = Math.max(1, Math.round(bitmap.width * scale))
      const height = Math.max(1, Math.round(bitmap.height * scale))

      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height

      const ctx = canvas.getContext('2d')
      if (!ctx) return file

      ctx.drawImage(bitmap, 0, 0, width, height)

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY),
      )

      // Se a "compressão" não reduziu, o original é a melhor versão
      if (!blob || blob.size >= file.size) return file

      const baseName = file.name.replace(/\.\w+$/, '') || 'foto'
      return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' })
    } finally {
      bitmap.close()
    }
  } catch {
    return file
  }
}
