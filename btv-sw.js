// Saves the BTV guide on the phone so it opens with no reception.
// Only answers for the guide's own files; every other page in this site is left alone.
const CACHE = 'btv-guide-v3'
const FILES = ['btv.html', 'btv-manifest.json', 'btv-icon.png']
const OWN = new Set(FILES.map(f => new URL(f, self.registration.scope).href))

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('btv-guide-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url); url.search = ''; url.hash = ''
  if (e.request.method !== 'GET' || !OWN.has(url.href)) return
  // Saved copy first (works offline); refresh it in the background when there is reception.
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(url.href)
    const net = fetch(e.request).then(r => { if (r.ok) c.put(url.href, r.clone()); return r }).catch(() => null)
    return hit || (await net) || new Response('Offline and not saved yet. Open the guide once with reception.', { status: 503, headers: { 'Content-Type': 'text/plain' } })
  }))
})
