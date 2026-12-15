/* Word Wonders offline service worker. Generated at build time by vite.config.ts,
   which fills in the precache list (every file in dist) and a version hash of them. */
const VERSION = '__VERSION__'
const CACHE = `ww-${VERSION}`
const RUNTIME = 'ww-runtime'
const PRECACHE = __PRECACHE__

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ww-') && k !== CACHE && k !== RUNTIME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)

  // App pages: network first so updates arrive, cached shell when offline.
  if (req.mode === 'navigate' && url.origin === self.location.origin) {
    e.respondWith(fetch(req).catch(() => caches.match('./index.html', { ignoreSearch: true })))
    return
  }
  // Our own built files: cache first (their names change when their content does).
  if (url.origin === self.location.origin) {
    e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)))
    return
  }
  // Google Fonts: keep a copy after the first online visit so text looks right offline.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.open(RUNTIME).then((c) => c.match(req).then((hit) => {
        const net = fetch(req).then((res) => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res }).catch(() => hit)
        return hit || net
      })),
    )
  }
  // Everything else (the Baniantree account SDK) goes to the network; it is optional offline.
})
