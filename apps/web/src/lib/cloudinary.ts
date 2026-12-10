/**
 * Remove um asset órfão do Cloudinary via endpoint assinado server-side.
 * Best-effort: nunca lança — uma falha de cleanup não deve afetar o usuário.
 */
export async function deleteCloudinaryAsset(publicId: string): Promise<void> {
  try {
    await fetch('/api/cloudinary-destroy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ publicId }),
      keepalive: true,
    })
  } catch {
    // silencioso por design
  }
}
