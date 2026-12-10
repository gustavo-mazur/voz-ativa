import { describe, it, expect, vi, beforeEach } from 'vitest'
import { deleteCloudinaryAsset } from './cloudinary'

describe('deleteCloudinaryAsset', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('faz POST para /api/cloudinary-destroy com o publicId', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', fetchMock)

    await deleteCloudinaryAsset('chamados/abc123')

    expect(fetchMock).toHaveBeenCalledWith('/api/cloudinary-destroy', expect.objectContaining({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ publicId: 'chamados/abc123' }),
      keepalive: true,
    }))
  })

  it('nunca lanca, mesmo se o fetch falhar (best-effort)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('rede')))
    await expect(deleteCloudinaryAsset('chamados/abc123')).resolves.toBeUndefined()
  })
})
