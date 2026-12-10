import '@/styles/globals.css'
import { useEffect } from 'react'
import type { AppProps } from 'next/app'
import { useRouter } from 'next/router'
import { ChakraProvider } from '@chakra-ui/react'
import { theme } from '@/theme'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAdminAuthStore } from '@/stores/adminAuthStore'

const queryClient = new QueryClient()

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter()
  const setAdmin = useAdminAuthStore((s) => s.setAdmin)
  const perfil = useAdminAuthStore((s) => s.perfil)

  useEffect(() => {
    if (perfil?.senha_provisoria && router.pathname !== '/trocar-senha') {
      void router.replace('/trocar-senha')
    }
  }, [perfil, router])

  useEffect(() => {
    void supabase.auth.getSession().then(({ data: { session } }) => {
      setAdmin(session?.user ?? null)
      useAdminAuthStore.setState({ loading: false })
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAdmin(session?.user ?? null)
      useAdminAuthStore.setState({ loading: false })
    })

    return () => {
      subscription.unsubscribe()
    }
  }, [setAdmin])

  return (
    <QueryClientProvider client={queryClient}>
      <ChakraProvider theme={theme}>
        <Component {...pageProps} />
      </ChakraProvider>
    </QueryClientProvider>
  )
}
