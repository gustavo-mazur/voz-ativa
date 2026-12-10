import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useCamera } from './useCamera'

describe('useCamera hook', () => {
  function getUserMediaMock(): Mock {
    return navigator.mediaDevices.getUserMedia as unknown as Mock
  }

  beforeEach(() => {
    vi.clearAllMocks()
    
    // Configura o mock do getUserMedia para ser uma Promise resolvida por padrão
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: vi.fn().mockResolvedValue({
          getTracks: () => [{ stop: vi.fn() }],
        }),
      },
      configurable: true,
    })
  })

  it('deve inicializar supported como true após a montagem se o navegador suportar', () => {
    const { result } = renderHook(() => useCamera())
    expect(result.current.supported).toBe(true)
  })

  it('deve marcar supported como false se getUserMedia não existir', () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {}, // Sem getUserMedia
      configurable: true,
    })
    
    const { result } = renderHook(() => useCamera())
    expect(result.current.supported).toBe(false)
  })

  it('deve iniciar a câmera com sucesso', async () => {
    const { result } = renderHook(() => useCamera())

    await act(async () => {
      await result.current.startCamera()
    })

    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({
      video: { facingMode: 'environment' },
      audio: false,
    })
    expect(result.current.error).toBeNull()
  })

  it('deve definir mensagem de erro ao negar permissão (NotAllowedError)', async () => {
    const notAllowedError = new DOMException('Permission denied', 'NotAllowedError')
    getUserMediaMock().mockRejectedValueOnce(notAllowedError)

    const { result } = renderHook(() => useCamera())

    await act(async () => {
      await result.current.startCamera()
    })

    expect(result.current.error).toBe('Permissão de câmera negada. Ative nas configurações.')
  })

  it('deve definir mensagem de erro genérica em outras falhas', async () => {
    getUserMediaMock().mockRejectedValueOnce(new Error('Hardware missing'))

    const { result } = renderHook(() => useCamera())

    await act(async () => {
      await result.current.startCamera()
    })

    expect(result.current.error).toBe('Não foi possível acessar a câmera.')
  })

  it('deve descartar o stream se getUserMedia resolver após o unmount', async () => {
    const stopTrack = vi.fn()
    let resolveStream: (s: unknown) => void = () => {}
    getUserMediaMock().mockReturnValueOnce(
      new Promise((resolve) => {
        resolveStream = resolve
      }),
    )

    const { result, unmount } = renderHook(() => useCamera())

    let startPromise: Promise<void> = Promise.resolve()
    act(() => {
      startPromise = result.current.startCamera()
    })

    // Usuário sai da página antes do getUserMedia resolver
    unmount()

    await act(async () => {
      resolveStream({ getTracks: () => [{ stop: stopTrack }] })
      await startPromise
    })

    expect(stopTrack).toHaveBeenCalled()
  })

  it('deve parar o stream antigo quando duas chamadas de startCamera concorrem', async () => {
    const stopTrackAntigo = vi.fn()
    const stopTrackNovo = vi.fn()
    let resolvePrimeiro: (s: unknown) => void = () => {}

    getUserMediaMock()
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolvePrimeiro = resolve
        }),
      )
      .mockResolvedValueOnce({ getTracks: () => [{ stop: stopTrackNovo }] })

    const { result } = renderHook(() => useCamera())

    let primeiraChamada: Promise<void> = Promise.resolve()
    act(() => {
      primeiraChamada = result.current.startCamera()
    })

    // Segunda chamada dispara antes da primeira resolver (cenário do retakePhoto + useEffect)
    await act(async () => {
      await result.current.startCamera()
    })

    // A primeira resolve atrasada — o stream dela deve ser descartado
    await act(async () => {
      resolvePrimeiro({ getTracks: () => [{ stop: stopTrackAntigo }] })
      await primeiraChamada
    })

    expect(stopTrackAntigo).toHaveBeenCalled()
    expect(stopTrackNovo).not.toHaveBeenCalled()
  })

  it('deve parar a câmera quando a aba vai pra segundo plano', async () => {
    const stopTrack = vi.fn()
    getUserMediaMock().mockResolvedValue({
      getTracks: () => [{ stop: stopTrack }],
    })

    const { result } = renderHook(() => useCamera())

    await act(async () => {
      await result.current.startCamera()
    })

    act(() => {
      Object.defineProperty(document, 'visibilityState', {
        value: 'hidden',
        configurable: true,
      })
      document.dispatchEvent(new Event('visibilitychange'))
    })

    expect(stopTrack).toHaveBeenCalled()

    // Ao voltar pra aba, a câmera religa sozinha
    await act(async () => {
      Object.defineProperty(document, 'visibilityState', {
        value: 'visible',
        configurable: true,
      })
      document.dispatchEvent(new Event('visibilitychange'))
    })

    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledTimes(2)
  })
})
