import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { compressImage } from './image-compression'

// jsdom não implementa createImageBitmap nem canvas real — mockamos ambos
describe('compressImage', () => {
  const closeBitmap = vi.fn()
  let canvasDims: { width: number; height: number } | null = null
  let blobResult: Blob | null

  function makeFile(sizeBytes: number, type = 'image/jpeg', name = 'foto-teste.jpeg'): File {
    return new File([new Uint8Array(sizeBytes)], name, { type })
  }

  beforeEach(() => {
    canvasDims = null
    blobResult = new Blob([new Uint8Array(100 * 1024)], { type: 'image/jpeg' })

    vi.stubGlobal(
      'createImageBitmap',
      vi.fn().mockResolvedValue({ width: 4000, height: 3000, close: closeBitmap }),
    )
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D)
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (
      this: HTMLCanvasElement,
      callback: BlobCallback,
    ) {
      canvasDims = { width: this.width, height: this.height }
      callback(blobResult)
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('redimensiona foto grande para no máximo 1600px no lado maior', async () => {
    const original = makeFile(3 * 1024 * 1024)

    const result = await compressImage(original)

    expect(canvasDims).toEqual({ width: 1600, height: 1200 })
    expect(result.type).toBe('image/jpeg')
    expect(result.name).toBe('foto-teste.jpg')
    expect(result.size).toBeLessThan(original.size)
    expect(closeBitmap).toHaveBeenCalled()
  })

  it('não amplia foto que já é menor que o limite de dimensão', async () => {
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn().mockResolvedValue({ width: 800, height: 600, close: closeBitmap }),
    )
    const original = makeFile(2 * 1024 * 1024)

    await compressImage(original)

    expect(canvasDims).toEqual({ width: 800, height: 600 })
  })

  it('pula arquivos já leves sem reencodar', async () => {
    const original = makeFile(200 * 1024)

    const result = await compressImage(original)

    expect(result).toBe(original)
    expect(createImageBitmap).not.toHaveBeenCalled()
  })

  it('pula GIF para não destruir animação', async () => {
    const original = makeFile(2 * 1024 * 1024, 'image/gif', 'animado.gif')

    const result = await compressImage(original)

    expect(result).toBe(original)
    expect(createImageBitmap).not.toHaveBeenCalled()
  })

  it('devolve o original quando o navegador não decodifica (ex.: HEIC)', async () => {
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn().mockRejectedValue(new Error('unsupported format')),
    )
    const original = makeFile(2 * 1024 * 1024, 'image/heic', 'iphone.heic')

    const result = await compressImage(original)

    expect(result).toBe(original)
  })

  it('devolve o original se o resultado sair maior que a entrada', async () => {
    blobResult = new Blob([new Uint8Array(5 * 1024 * 1024)], { type: 'image/jpeg' })
    const original = makeFile(1024 * 1024)

    const result = await compressImage(original)

    expect(result).toBe(original)
  })
})
