import { type NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

const PROTECTED_ROUTES = ['/perfil', '/meus-chamados', '/novo-chamado']

function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_ROUTES.some((route) => pathname.startsWith(route))
}

function resolveSlug(request: NextRequest): string {
  const host = (request.headers.get('host') ?? '').split(':')[0] ?? ''

  // Em dominios da Vercel (*.vercel.app) e em localhost, o primeiro rotulo do
  // host NAO e um municipio (e o nome do projeto/preview). Nesses casos usamos
  // a env var. So tratamos o primeiro rotulo como slug em dominio proprio
  // (ex.: santahelena.vozativa.com.br). Segue o padrao extractSubdomain do
  // starter kit multi-tenant da Vercel, que ignora *.vercel.app sem tenant.
  const isVercelOrLocal =
    host.endsWith('.vercel.app') ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host === '127.0.0.1'

  if (!isVercelOrLocal) {
    const parts = host.split('.')
    const isSubdomain = parts.length >= 3 && parts[0] !== 'www'
    if (isSubdomain && parts[0]) {
      return parts[0]
    }
  }

  return process.env.NEXT_PUBLIC_MUNICIPIO_SLUG ?? 'santahelena'
}

export async function middleware(request: NextRequest) {
  const slug = resolveSlug(request)
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-municipio-slug', slug)

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  })
  response.headers.set('x-municipio-slug', slug)

  if (!isProtectedRoute(request.nextUrl.pathname)) {
    return response
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''

  if (!supabaseUrl || !supabaseKey) {
    // fallow-ignore-next-line
    return NextResponse.redirect(new URL('/login', request.url))
  }

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options)
        })
      },
    },
  })

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    const redirectUrl = new URL('/login', request.url)
    redirectUrl.searchParams.set('redirect', request.nextUrl.pathname)
    // fallow-ignore-next-line
    return NextResponse.redirect(redirectUrl)
  }

  return response
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/).*)'],
}
