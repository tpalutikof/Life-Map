/* Tommy's map on its own website.
   Gives the app the same storage interface it had on Claude (window.claude.use('db' | 'assets')),
   backed by Supabase: sign-in, a private `items` table and a private `photos` bucket.
   Keeps a copy in this browser so the map opens offline. */
(() => {
  const C = window.MAP_CONFIG || {};
  window.SITE = true;
  if (!C.url || !C.anonKey || C.url.includes('YOUR-')) {
    document.addEventListener('DOMContentLoaded', () => showSetup());
    window.claude = { use: () => new Promise(() => {}) };
    return;
  }
  const sb = supabase.createClient(C.url, C.anonKey, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'tlm-auth' } });
  window.SB = sb;
  let uid = null, readyFn;
  const ready = new Promise(r => (readyFn = r));
  const CK = 'tlm-cache';

  /* ---------- service worker: offline app + private photos ---------- */
  function tellSW(session) {
    const msg = { type: 'auth', url: C.url, key: C.anonKey, token: session?.access_token || null, uid: session?.user?.id || null };
    navigator.serviceWorker?.controller?.postMessage(msg);
    navigator.serviceWorker?.ready.then(r => r.active?.postMessage(msg)).catch(() => {});
  }
  if ('serviceWorker' in navigator) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!had && !sessionStorage.getItem('tlm-sw-reload')) { sessionStorage.setItem('tlm-sw-reload', '1'); location.reload(); }
    });
  }

  /* ---------- auto-update: reload when a newer version is on the site ---------- */
  let lastCheck = 0;
  function busy() {
    const a = document.activeElement;
    return document.querySelector('#ov.on, .hmod') || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || (a && a.isContentEditable);
  }
  async function checkUpdate(force) {
    if (!window.BUILD || (!force && Date.now() - lastCheck < 60000)) return;
    lastCheck = Date.now();
    try {
      navigator.serviceWorker?.getRegistration().then(r => r?.update()).catch(() => {});
      const t = await (await fetch('index.html?v=' + Date.now(), { cache: 'no-store' })).text();
      const m = t.match(/window\.BUILD='(\d+)'/);
      if (m && m[1] > window.BUILD) {
        if (busy()) { setTimeout(() => checkUpdate(true), 30000); return; }
        location.reload();
      }
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkUpdate(); });
  addEventListener('focus', () => checkUpdate());
  setInterval(() => { if (document.visibilityState === 'visible') checkUpdate(true); }, 30 * 60000);

  /* ---------- sign in ---------- */
  function signedIn(session) {
    tellSW(session);
    if (uid) return;
    uid = session.user.id;
    document.querySelector('.tlm-login')?.remove();
    readyFn();
    setTimeout(() => { window.siteReady = true; dispatchEvent(new Event('site-ready')); }, 0);
  }
  sb.auth.onAuthStateChange((ev, s) => { if (s) signedIn(s); else if (ev === 'SIGNED_OUT') location.reload(); });
  sb.auth.getSession().then(({ data }) => {
    if (data.session) signedIn(data.session);
    else if (localStorage.getItem(CK) && !navigator.onLine) { uid = 'offline'; readyFn(); }
    else showLogin();
  });
  window.signOut = async () => { try { localStorage.removeItem(CK); localStorage.removeItem('tommy-life-map-pending'); } catch (e) {} await sb.auth.signOut(); };

  function showLogin() {
    const go = () => {
      if (document.querySelector('.tlm-login')) return;
      const d = document.createElement('div');
      d.className = 'tlm-login';
      d.innerHTML = `<form><h1>Tommy's map</h1><p>Sign in to open your map.</p>
        <label>Email<input type="email" name="e" autocomplete="username" required></label>
        <label>Password<input type="password" name="p" autocomplete="current-password" required></label>
        <button>Sign in</button><p class="m" role="status"></p></form>`;
      d.querySelector('form').onsubmit = async ev => {
        ev.preventDefault();
        const f = ev.target, m = f.querySelector('.m');
        m.textContent = 'Signing in…';
        const { error } = await sb.auth.signInWithPassword({ email: f.e.value.trim(), password: f.p.value });
        if (error) m.textContent = navigator.onLine ? 'That email and password did not match.' : 'You are offline. Connect to sign in.';
      };
      document.body.append(d);
    };
    document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : go();
  }
  function showSetup() {
    const d = document.createElement('div');
    d.className = 'tlm-login';
    d.innerHTML = `<form><h1>Almost there</h1><p>Add your Supabase address and public key to <b>config.js</b>, as the setup guide shows, then reload.</p></form>`;
    document.body.append(d);
  }

  function warn(e) {
    const go = () => {
      document.querySelector('.tlm-warn')?.remove();
      const d = document.createElement('div');
      d.className = 'tlm-warn';
      d.setAttribute('role', 'alert');
      d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:98;background:#9b2c2c;color:#fff;padding:12px 14px;border-radius:12px;font:500 15px/1.35 Barlow,system-ui,sans-serif;box-shadow:0 6px 20px rgb(0 0 0/.3)';
      d.textContent = "Can't reach your saved map, so changes stay on this device for now. (" + (e?.message || e?.code || 'unknown error') + ')';
      d.onclick = () => d.remove();
      document.body.append(d);
    };
    document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', go) : go();
  }

  /* ---------- db: same shape the app already uses ---------- */
  let map = new Map(), listeners = [];
  try { (JSON.parse(localStorage.getItem(CK)) || []).forEach(d => map.set(d.id, d)); } catch (e) {}
  const saveCache = () => { try { localStorage.setItem(CK, JSON.stringify([...map.values()])); } catch (e) {} };
  const emit = () => { saveCache(); const snap = { docs: [...map.values()].map(d => ({ id: d.id, data: () => d })) }; listeners.forEach(f => f(snap)); };
  async function load() {
    if (!uid || uid === 'offline') return;
    const all = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from('items').select('id,data').range(from, from + 999);
      if (error) throw error;
      all.push(...data);
      if (data.length < 1000) break;
    }
    map = new Map(all.map(r => [r.id, { ...r.data, id: r.id }]));
    emit();
  }
  let subbed = false;
  function subscribe() {
    if (subbed || !uid || uid === 'offline') return;
    subbed = true;
    sb.channel('items').on('postgres_changes', { event: '*', schema: 'public', table: 'items' }, p => {
      if (p.eventType === 'DELETE') { if (p.old?.id) map.delete(p.old.id); }
      else if (p.new?.owner === uid) map.set(p.new.id, { ...p.new.data, id: p.new.id });
      emit();
    }).subscribe();
  }
  addEventListener('online', () => load().catch(() => {}));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load().catch(() => {}); });
  addEventListener('site-ready', () => { subscribe(); });

  const dbNs = {
    collection: () => ({
      onSnapshot(cb, onErr) {
        listeners.push(cb);
        if (map.size) setTimeout(emit, 0);
        load().then(subscribe).catch(e => { if (navigator.onLine) warn(e); if (!map.size) { if (navigator.onLine) onErr?.(e); else setTimeout(emit, 0); } });
        return () => { listeners = listeners.filter(f => f !== cb); };
      }
    }),
    doc: path => {
      const id = path.split('/').pop();
      return {
        async set(data) {
          const { error } = await sb.from('items').upsert({ owner: uid, id, data, updated_at: new Date().toISOString() });
          if (error) throw error;
          map.set(id, { ...data, id }); saveCache();
        },
        async delete() {
          const { error } = await sb.from('items').delete().eq('id', id);
          if (error) throw error;
          map.delete(id); saveCache();
        }
      };
    }
  };

  /* ---------- photos: private bucket, served to the page by the service worker ---------- */
  const ext = b => ({ 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[b.type] || 'jpg');
  async function putPhoto(id, blob) {
    const { error } = await sb.storage.from('photos').upload(`${uid}/${id}`, blob, { upsert: true, contentType: blob.type || 'image/jpeg', cacheControl: '31536000' });
    if (error) throw error;
    try { const c = await caches.open('tlm-photos'); await c.put(new URL('_blob/' + encodeURIComponent(id), location.href).href, new Response(blob, { headers: { 'content-type': blob.type || 'image/jpeg' } })); } catch (e) {}
    return { id };
  }
  const assetsNs = {
    upload: blob => putPhoto(crypto.randomUUID() + '.' + ext(blob), blob),
    uploadAs: (id, blob) => putPhoto(id, blob)
  };

  /* ---------- phone: notifications and calendar feed ---------- */
  const FN = C.url + '/functions/v1/map';
  const b64u = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
  window.mapPhone = {
    supported: () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
    installed: () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
    ios: () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
    async state() {
      if (!this.supported()) return 'unsupported';
      if (Notification.permission === 'denied') return 'denied';
      const reg = await navigator.serviceWorker.ready, s = await reg.pushManager.getSubscription();
      return s ? 'on' : 'off';
    },
    async enable() {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') throw new Error(perm === 'denied' ? 'denied' : 'dismissed');
      const reg = await navigator.serviceWorker.ready;
      let s = await reg.pushManager.getSubscription();
      if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(C.vapidPublic) });
      const j = s.toJSON();
      const { error } = await sb.from('push_subs').upsert({ endpoint: j.endpoint, owner: uid, p256dh: j.keys.p256dh, auth: j.keys.auth });
      if (error) throw error;
    },
    async disable() {
      const reg = await navigator.serviceWorker.ready, s = await reg.pushManager.getSubscription();
      if (s) { await sb.from('push_subs').delete().eq('endpoint', s.endpoint); await s.unsubscribe(); }
    },
    async test() {
      const { data } = await sb.auth.getSession();
      const r = await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.session?.access_token }, body: JSON.stringify({ type: 'test' }) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return (await r.json()).sent;
    },
    async ext() {
      const { data } = await sb.auth.getSession();
      const r = await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.session?.access_token }, body: JSON.stringify({ type: 'ext' }) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    },
    async call(type, extra) {
      const { data } = await sb.auth.getSession();
      const r = await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.session?.access_token }, body: JSON.stringify({ ...(extra || {}), type }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status);
      return j;
    },
    spCallback: () => FN + '/spotify-callback',
    async calLink(fresh) {
      if (fresh) await sb.from('cal_tokens').delete().eq('owner', uid);
      let { data, error } = await sb.from('cal_tokens').select('token').maybeSingle();
      if (error) throw error;
      if (!data) { const r = await sb.from('cal_tokens').insert({ owner: uid }).select('token').single(); if (r.error) throw r.error; data = r.data; }
      return FN + '?cal=' + data.token;
    }
  };

  window.claude = {
    use: async name => {
      await ready;
      if (name === 'db') return dbNs;
      if (name === 'assets') return uid === 'offline' ? null : assetsNs;
      return null;
    }
  };
})();
