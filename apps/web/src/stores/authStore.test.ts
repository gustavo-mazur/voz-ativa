import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest'
import type { User } from '@supabase/supabase-js'
import { useAuthStore, type Usuario } from './authStore'
import { supabase } from '@/lib/supabase'

// Mock do Supabase
vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      signOut: vi.fn(),
    },
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(),
      upsert: vi.fn().mockReturnThis(),
      single: vi.fn(),
    })),
  },
}))

vi.mock('@/env', () => ({
  env: {
    NEXT_PUBLIC_MUNICIPIO_SLUG: 'santahelena',
  },
}))

const fromMock = supabase.from as unknown as Mock

function createUser(id = 'user-123'): User {
  return {
    id,
    app_metadata: {},
    user_metadata: {},
    aud: 'authenticated',
    created_at: '2023-01-01T00:00:00.000Z',
  }
}

function createPerfil(overrides: Partial<Usuario> = {}): Usuario {
  return {
    id: 'user-123',
    municipio_id: 'mun-1',
    telefone: '+5545999110001',
    nickname: 'tester',
    consentimento_lgpd: true,
    consentimento_at: '2023-01-01T00:00:00.000Z',
    nivel: 'OBSERVADOR',
    total_chamados: 0,
    total_resolvidos: 0,
    criado_em: '2023-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('Auth Store (Zustand)', () => {
  beforeEach(() => {
    // Reset da store antes de cada teste
    useAuthStore.setState({ user: null, perfil: null, loading: true })
    vi.clearAllMocks()
  })

  it('deve inicializar com estado vazio e loading', () => {
    const state = useAuthStore.getState()
    expect(state.user).toBeNull()
    expect(state.perfil).toBeNull()
    expect(state.loading).toBe(true)
  })

  it('deve carregar o perfil ao setar um usuário válido', async () => {
    const mockUser = createUser()
    const mockPerfil = createPerfil()

    // Mock do retorno da API Supabase com sucesso e tipo válido
    const maybeSingleMock = vi
      .fn()
      .mockResolvedValue({ data: mockPerfil, error: null })
    fromMock.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: maybeSingleMock,
    })

    const setUser = useAuthStore.getState().setUser
    setUser(mockUser)

    expect(useAuthStore.getState().user).toEqual(mockUser)
    
    // Aguarda fetchPerfil resolver
    await new Promise((r) => setTimeout(r, 0))

    expect(maybeSingleMock).toHaveBeenCalled()
    expect(useAuthStore.getState().perfil).toEqual(mockPerfil)
  })

  it('deve limpar os dados ao setar usuário como null (logout sincrono)', () => {
    useAuthStore.setState({ perfil: createPerfil({ id: 'test' }) })
    useAuthStore.getState().setUser(null)
    expect(useAuthStore.getState().perfil).toBeNull()
  })

  it('deve limpar o perfil caso ocorra erro ao buscar perfil na API (Credenciais Inválidas)', async () => {
    useAuthStore.setState({
      user: createUser(),
      perfil: createPerfil({ id: 'old-data' }),
    })
    
    // Mock simulando erro do banco (ex: token revogado)
    const maybeSingleMock = vi
      .fn()
      .mockResolvedValue({ data: null, error: { message: 'Invalid credentials' } })
    fromMock.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: maybeSingleMock,
    })

    await useAuthStore.getState().fetchPerfil()

    // O estado deve limpar o perfil por questão de segurança
    expect(useAuthStore.getState().perfil).toBeNull()
  })

  it('deve criar perfil quando o usuário autenticado ainda não existe em usuarios', async () => {
    const user = createUser('user-sem-perfil')
    const perfilCriado = createPerfil({
      id: 'user-sem-perfil',
      municipio_id: 'municipio-santahelena',
    })

    const usuarioQuery = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    }
    const municipioQuery = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi
        .fn()
        .mockResolvedValue({ data: { id: 'municipio-santahelena' }, error: null }),
    }
    const upsertQuery = {
      upsert: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: perfilCriado, error: null }),
    }

    fromMock
      .mockReturnValueOnce(usuarioQuery)
      .mockReturnValueOnce(municipioQuery)
      .mockReturnValueOnce(upsertQuery)

    useAuthStore.setState({ user, perfil: null })
    await useAuthStore.getState().fetchPerfil()

    expect(upsertQuery.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'user-sem-perfil',
        municipio_id: 'municipio-santahelena',
        consentimento_lgpd: true,
      }),
      { onConflict: 'id' },
    )
    expect(useAuthStore.getState().perfil).toEqual(perfilCriado)
  })

  it('deve limpar os dados após signOut() e chamar a API do Supabase', async () => {
    useAuthStore.setState({
      user: createUser('user-1'),
      perfil: createPerfil({ id: 'perfil-1' }),
    })
    
    await useAuthStore.getState().signOut()

    expect(supabase.auth.signOut).toHaveBeenCalled()
    expect(useAuthStore.getState().user).toBeNull()
    expect(useAuthStore.getState().perfil).toBeNull()
  })
})
