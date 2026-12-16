/* Offline support for Tommy's map.
   - App files: network first, cached copy when offline.
   - Photos (_blob/<id>): fetched from the private Supabase bucket with your sign-in, then kept on this device. */
const V = 'tlm-v2';
const SHELL = ['./', 'index.html', 'backend.js', 'config.js', 'vendor/supabase.js', 'vendor/jszip.min.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
let auth = null;

self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== V && k !== 'tlm-photos' && k !== 'tlm-auth') await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('message', e => {
  if (e.data?.type !== 'auth') return;
  auth = e.data;
  e.waitUntil(caches.open('tlm-auth').then(c => c.put('auth', new Response(JSON.stringify(auth)))));
});
async function getAuth() {
  if (auth) return auth;
  try { const r = await (await caches.open('tlm-auth')).match('auth'); if (r) auth = await r.json(); } catch (e) {}
  return auth;
}

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const scope = new URL(self.registration.scope);
  if (u.origin === scope.origin && u.pathname.startsWith(scope.pathname + '_blob/')) { e.respondWith(photo(e.request, u)); return; }
  if (u.origin !== scope.origin) return; // Supabase calls and anything else go straight to the network
  if (u.pathname.endsWith('/invite.html')) return; // friends' invite page is always live
  e.respondWith((async () => {
    const c = await caches.open(V);
    try {
      const r = await fetch(e.request);
      if (r.ok) c.put(e.request, r.clone());
      return r;
    } catch (err) {
      return (await c.match(e.request, { ignoreSearch: true })) || (await c.match('index.html')) || Response.error();
    }
  })());
});

async function photo(req, u) {
  const c = await caches.open('tlm-photos');
  const hit = await c.match(req.url);
  if (hit) return hit;
  const a = await getAuth();
  if (!a?.token) return new Response('', { status: 404 });
  const id = decodeURIComponent(u.pathname.split('/_blob/')[1] || '');
  try {
    const r = await fetch(`${a.url}/storage/v1/object/authenticated/photos/${a.uid}/${encodeURIComponent(id)}`, { headers: { Authorization: 'Bearer ' + a.token, apikey: a.key } });
    if (r.ok) { c.put(req.url, r.clone()); return r; }
    return new Response('', { status: r.status });
  } catch (err) { return new Response('', { status: 504 }); }
}

/* notifications from the map's Supabase function */
self.addEventListener('push', e => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch (err) { m = { title: "Tommy's map", body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(m.title || "Tommy's map", {
    body: m.body || '', tag: m.tag, icon: 'icon-192.png', badge: 'icon-192.png', data: { url: m.url || './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const to = new URL(e.notification.data?.url || './', self.registration.scope).href;
  e.waitUntil((async () => {
    for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) {
      if (c.url.startsWith(self.registration.scope)) { await c.focus(); return c.navigate ? c.navigate(to) : null; }
    }
    return self.clients.openWindow(to);
  })());
});
