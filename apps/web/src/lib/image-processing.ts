/**
 * Detecta todos os rostos em uma imagem hospedada no Cloudinary
 * e aplica um efeito de blur em cada um deles para preservar a privacidade.
 *
 * Utiliza o recurso nativo de transformação on-the-fly do Cloudinary.
 *
 * @param url A URL segura (secure_url) retornada pelo Cloudinary.
 * @returns A URL modificada com a transformação de blur de rostos.
 */
export function applyFaceBlur(url: string): string {
  if (!url || typeof url !== 'string') return url

  // Verifica se é uma URL do Cloudinary válida para transformação
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) {
    return url
  }

  // Verifica se já possui a transformação para não duplicar
  if (url.includes('/e_blur_faces')) {
    return url
  }

  // Insere a transformação de blur logo após o segmento '/upload/'
  // e_blur_faces:1000 aplica o blur máximo nativo do Cloudinary
  return url.replace('/upload/', '/upload/e_blur_faces:1000/')
}
