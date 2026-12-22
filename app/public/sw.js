// Runs when the page is closed. It shows the tap, opens the right game,
// and keeps a copy of the page for when your phone reloads it in the one corner with no signal.
const KEEP = 'nhf-1', here = self.location.origin

self.addEventListener('install', (e) => e.waitUntil(caches.open(KEEP).then((c) => c.add('/')).then(() => self.skipWaiting())))
self.addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== KEEP) await caches.delete(k); await self.clients.claim() })()))

self.addEventListener('fetch', (e) => {
  const q = e.request, url = new URL(q.url)
  if (q.method !== 'GET' || url.origin !== here || url.pathname.startsWith('/api/')) return
  if (q.mode === 'navigate') e.respondWith(page(q))
  else if (url.pathname.startsWith('/assets/')) e.respondWith(part(q))
})
// Always the newest page if there's any signal. Every address is the same page, so one copy does.
async function page(q) {
  const c = await caches.open(KEEP), old = await c.match('/')
  try {
    const res = await Promise.race([fetch(q), new Promise((_, no) => setTimeout(no, old ? 4000 : 30000))])
    if (res.ok && !res.redirected) await c.put('/', res.clone())
    return res
  } catch (x) { if (old) return old; throw x }
}
// The pieces never change once they've got a name, so the copy's as good as the real one.
async function part(q) {
  const c = await caches.open(KEEP), old = await c.match(q); if (old) return old
  const res = await fetch(q)
  if (res.ok) { await c.put(q, res.clone()); const all = (await c.keys()).filter((x) => x.url.includes('/assets/')); for (const x of all.slice(0, Math.max(0, all.length - 40))) await c.delete(x) }
  return res
}

self.addEventListener('push', (e) => {
  let n = {}; try { n = e.data.json().notification || {} } catch {}
  e.waitUntil(Promise.all([
    self.registration.showNotification(n.title || 'No Hard Feelings', { body: n.body || '', tag: n.tag, renotify: !!n.tag, icon: '/icon-192.png', badge: '/badge-96.png', vibrate: [80, 50, 80], data: { go: n.navigate } }),
    self.navigator.setAppBadge ? self.navigator.setAppBadge(1).catch(() => {}) : null,
  ]))
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  let go = new URL('/', here); try { const u = new URL(e.notification.data.go); if (u.origin === here) go = u } catch {}
  e.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true }), mine = open.find((w) => new URL(w.url).pathname === go.pathname)
    return mine ? mine.focus() : self.clients.openWindow(go.href)
  })())
})
