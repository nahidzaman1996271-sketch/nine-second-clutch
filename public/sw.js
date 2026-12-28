// Keeps the game playable without a connection. Scores are never cached here; the page queues them.
const CACHE = 'nsc-1'

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const page = await fetch('/', { cache: 'reload' })
      const html = await page.clone().text()
      const files = [...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map((match) => match[1])
      const cache = await caches.open(CACHE)
      await cache.put('/', page)
      await cache.addAll(files)
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return
  const isPage = event.request.mode === 'navigate'
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE)
      const key = isPage ? '/' : event.request
      // Some hosts add a Vary header, which would hide the saved copy from script requests.
      const saved = await cache.match(key, { ignoreVary: true })
      // Built files have a hash in their name, so a saved copy is never out of date. The page itself is.
      if (saved && !isPage) return saved
      try {
        const fresh = await fetch(event.request)
        if (fresh.ok) await cache.put(key, fresh.clone())
        return fresh
      } catch (error) {
        if (saved) return saved
        throw error
      }
    })(),
  )
})
