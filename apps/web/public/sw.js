/* Service worker do Voz Ativa — deliberadamente mínimo.
 *
 * Estratégia:
 *  - Estáticos imutáveis do Next (/_next/static) e ícones: cache-first.
 *  - Navegações (HTML): network-first, com fallback pra última versão em cache
 *    e, em último caso, /offline.html.
 *  - Todo o resto (Supabase, tiles do mapa, APIs externas): não interceptado.
 *
 * Nunca cachear respostas de origem externa evita servir dado autenticado velho.
 */
const CACHE = 'voz-ativa-v1'
const OFFLINE_URL = '/offline.html'

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(OFFLINE_URL))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // Estáticos com hash no nome: seguros pra cache-first
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const cached = await cache.match(request)
        if (cached) return cached
        const response = await fetch(request)
        if (response.ok) void cache.put(request, response.clone())
        return response
      }),
    )
    return
  }

  // Navegações: rede primeiro pra nunca prender o usuário numa versão velha
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          void caches.open(CACHE).then((cache) => cache.put(request, copy))
          return response
        })
        .catch(async () => {
          const cached = await caches.match(request)
          if (cached) return cached
          const offline = await caches.match(OFFLINE_URL)
          return offline ?? Response.error()
        }),
    )
  }
})
