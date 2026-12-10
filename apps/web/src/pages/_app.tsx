import '@/styles/globals.css'
import localFont from 'next/font/local'
import Head from 'next/head'
import { useEffect, useRef, useState } from 'react'
import type { AppProps } from 'next/app'
import { useRouter } from 'next/router'
import { ChakraProvider } from '@chakra-ui/react'
import { Global, css } from '@emotion/react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BottomNavigation } from '@/components/BottomNavigation'
import { OutboxPendenteBanner } from '@/components/OutboxPendenteBanner'
import { SplashScreen } from '@/components/SplashScreen'
import { useMunicipioConfig } from '@/hooks/useMunicipioConfig'
import { useOutboxSync } from '@/hooks/useOutboxSync'
import { setPreviousRoute } from '@/lib/navigation'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/authStore'
import { theme } from '@/theme'

const geistSans = localFont({
  src: '../fonts/GeistVF.woff',
  variable: '--font-geist-sans',
  weight: '100 900',
  display: 'swap',
})

const geistMono = localFont({
  src: '../fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
  weight: '100 900',
  display: 'swap',
})

// Instância única fora do componente — não recriada em re-renders
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Dados ficam frescos por 30s — evita refetch em toda navegação
      staleTime: 30_000,
      // Mantém dados em memória por 5 minutos após desmontar
      gcTime: 5 * 60_000,
      // 1 retry em vez de 3 — falha rápida, menos espera
      retry: 1,
      // Não refetch ao voltar ao app no celular
      refetchOnWindowFocus: false,
    },
  },
})
const NAV_ROUTES = new Set(['/', '/mapa', '/meus-chamados', '/perfil'])
// getUser() costuma resolver quase instantâneo (sessão em cookie local),
// então sem um piso a splash pisca rápido demais pra dar tempo de ver a
// logo. 1.4s é o suficiente pra registrar sem parecer travamento.
const MIN_SPLASH_MS = 1400

/**
 * Componente interno que vive DENTRO do QueryClientProvider.
 * Necessário para que useMunicipioConfig (e qualquer outro hook React Query)
 * tenha acesso ao QueryClient via contexto.
 */
function AppContent({ Component, pageProps }: AppProps) {
  const setUser = useAuthStore((s) => s.setUser)
  const user = useAuthStore((s) => s.user)
  const authLoading = useAuthStore((s) => s.loading)
  const router = useRouter()
  const currentRouteRef = useRef(router.asPath)
  const [minSplashElapsed, setMinSplashElapsed] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setMinSplashElapsed(true), MIN_SPLASH_MS)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    const handleRouteChange = (url: string) => {
      setPreviousRoute(currentRouteRef.current)
      currentRouteRef.current = url
    }

    router.events.on('routeChangeComplete', handleRouteChange)
    return () => {
      router.events.off('routeChangeComplete', handleRouteChange)
    }
  }, [router.events])

  const isMapaRoute = router.pathname === '/mapa' || router.pathname === '/'
  const shouldShowNav = (Boolean(user) || isMapaRoute) && NAV_ROUTES.has(router.pathname)

  useEffect(() => {
    // Registra o service worker (instalabilidade + fallback offline).
    // Só em produção: em dev o SW cachearia builds intermediários.
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js')
    }
  }, [])

  useEffect(() => {
    // Carrega o usuário autenticado na montagem inicial via validação no servidor.
    // getUser() faz round-trip ao Supabase e rejeita tokens revogados, evitando
    // estados de sessão inconsistentes que causam loops de redirecionamento.
    void supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user ?? null)
      useAuthStore.setState({ loading: false })
    })

    // Escuta mudanças de sessão (login, logout, refresh) — registrado UMA vez
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      useAuthStore.setState({ loading: false })
    })

    // Cleanup: cancela o listener ao desmontar
    return () => {
      subscription.unsubscribe()
    }
  }, [setUser])

  // Cor primária + id do município via React Query com cache de 24h.
  // Alimenta useCategorias e outros hooks dependentes sem round-trips extras.
  useMunicipioConfig()

  // Drena chamados pendentes do outbox offline quando user/perfil estiverem
  // prontos, na montagem do app e quando o evento 'online' disparar.
  useOutboxSync()

  return (
    <>
      <Head>
        {/* Viewport único do app: viewport-fit=cover libera as safe areas (notch,
            home indicator) pra CSS via env(safe-area-inset-*). */}
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
        />
      </Head>

      {/* Crossfade de 180ms entre rotas — só opacity, nunca transform:
          um ancestral com transform viraria containing block e quebraria os
          position:fixed do mapa (overlays, FAB) e do Leaflet. A nav fica fora
          da transição, persistente como num app nativo. */}
      <AnimatePresence initial={false} mode="wait">
        <motion.div
          key={router.pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
        >
          <Component {...pageProps} />
        </motion.div>
      </AnimatePresence>
      {shouldShowNav ? <BottomNavigation /> : null}
      <OutboxPendenteBanner />

      {/* Splash de boot — cobre a checagem inicial de sessão e some só depois
          do piso de MIN_SPLASH_MS, pra dar tempo de ver a logo mesmo quando
          getUser() resolve quase na hora. authLoading só transiciona
          true → false uma vez por sessão, então isto nunca reaparece em
          navegações internas. */}
      <AnimatePresence>{authLoading || !minSplashElapsed ? <SplashScreen /> : null}</AnimatePresence>
    </>
  )
}

export default function App(props: AppProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <ChakraProvider theme={theme}>
        <Global
          styles={css`
            :root {
              --font-geist-sans: ${geistSans.style.fontFamily};
              --font-geist-mono: ${geistMono.style.fontFamily};
            }
          `}
        />
        {/* reducedMotion="user": framer-motion segue a preferência do sistema
            (a regra CSS de prefers-reduced-motion não alcança animações JS) */}
        <MotionConfig reducedMotion="user">
          <AppContent {...props} />
        </MotionConfig>
      </ChakraProvider>
    </QueryClientProvider>
  )
}
