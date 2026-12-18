// Minimal in-browser stand-in for supabase-js, persisted in localStorage so pages share data.
(() => {
  const K = 'FAKE_DB', UID = '11111111-1111-1111-1111-111111111111';
  const load = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } };
  const save = d => localStorage.setItem(K, JSON.stringify(d));
  const T = n => { const d = load(); d[n] = d[n] || []; return [d, d[n]]; };
  const uuid = () => crypto.randomUUID();
  const chans = [];
  const notify = t => chans.forEach(c => c.h.filter(x => x.t === t).forEach(x => setTimeout(() => x.f({ eventType: '*', new: {}, old: {} }), 10)));
  function q(table, authed) {
    const st = { op: 'select', filters: [], cols: '*', single: false };
    const b = {
      select(c) { if (st.op === 'select' || !st.op) st.op = 'select'; st.ret = true; st.cols = c || '*'; return b; },
      range(a, z) { st.range = [a, z]; return b; }, order() { return b; },
      eq(k, v) { st.filters.push(r => String(r[k]) === String(v)); return b; },
      in(k, vs) { st.filters.push(r => vs.map(String).includes(String(r[k]))); return b; },
      insert(v) { st.op = 'insert'; st.val = v; return b; }, update(v) { st.op = 'update'; st.val = v; return b; },
      upsert(v) { st.op = 'upsert'; st.val = v; return b; }, delete() { st.op = 'delete'; return b; },
      single() { st.single = true; return b; }, maybeSingle() { st.single = true; return b; },
      then(res, rej) { return Promise.resolve().then(run).then(res, rej); }
    };
    function run() {
      if (!authed()) return { data: null, error: { message: 'not authed' } };
      const [d, rows] = T(table), m = r => st.filters.every(f => f(r));
      let out;
      if (st.op === 'select') {
        out = rows.filter(m);
        if (table === 'hangouts') out = out.map(h => ({ ...h, hangout_options: (d.hangout_options || []).filter(o => o.hangout_id === h.id), hangout_replies: (d.hangout_replies || []).filter(r => r.hangout_id === h.id) }));
        if (st.range) out = out.slice(st.range[0], st.range[1] + 1);
      } else if (st.op === 'insert') {
        const vs = (Array.isArray(st.val) ? st.val : [st.val]).map(v => ({ id: uuid(), ...(table === 'hangouts' ? { token: uuid().replace(/-/g, ''), status: 'open', owner: UID, created_at: new Date().toISOString() } : {}), ...(table === 'cal_tokens' ? { token: 'tok' + uuid().replace(/-/g, '') } : {}), ...v }));
        rows.push(...vs); out = vs;
      } else if (st.op === 'upsert') {
        const i = rows.findIndex(r => r.id === st.val.id); if (i < 0) rows.push(st.val); else rows[i] = st.val; out = [st.val];
      } else if (st.op === 'update') { out = rows.filter(m); out.forEach(r => Object.assign(r, st.val)); }
      else if (st.op === 'delete') { out = rows.filter(m); d[table] = rows.filter(r => !m(r)); if (table === 'hangouts') { const ids = out.map(h => h.id); d.hangout_options = (d.hangout_options || []).filter(o => !ids.includes(o.hangout_id)); d.hangout_replies = (d.hangout_replies || []).filter(o => !ids.includes(o.hangout_id)); } }
      save(d); if (st.op !== 'select') notify(table);
      return { data: st.single ? out[0] : out, error: null };
    }
    return b;
  }
  function rpc(name, a) {
    const d = load(), h = (d.hangouts || []).find(x => x.token === a.p_token);
    const R = v => Promise.resolve({ data: v, error: null }), E = m => Promise.resolve({ data: null, error: { message: m } });
    if (name === 'invite_get') {
      if (!h) return R(null);
      return R({ title: h.title, note: h.note, host: h.host_name || 'Tommy', status: h.status, final: h.final,
        options: (d.hangout_options || []).filter(o => o.hangout_id === h.id).map(o => ({ id: o.id, kind: o.kind, day: o.day || null, start_time: o.start_time ? o.start_time.slice(0, 5) : null, label: o.label || null, added_by: o.added_by || null })),
        replies: (d.hangout_replies || []).filter(r => r.hangout_id === h.id).map(r => ({ id: r.id, name: r.name, votes: r.votes, comment: r.comment })) });
    }
    if (!h) return E('not found'); if (h.status !== 'open') return E('closed');
    if (name === 'invite_reply') {
      d.hangout_replies = d.hangout_replies || [];
      let r = a.p_reply_id && d.hangout_replies.find(x => x.id === a.p_reply_id && x.edit_key === a.p_edit_key);
      if (r) Object.assign(r, { name: a.p_name, votes: a.p_votes, comment: a.p_comment || null, seen: false, updated_at: new Date().toISOString() });
      else { r = { id: uuid(), hangout_id: h.id, name: a.p_name, votes: a.p_votes, comment: a.p_comment || null, edit_key: uuid(), seen: false, updated_at: new Date().toISOString() }; d.hangout_replies.push(r); }
      save(d); notify('hangout_replies'); return R({ id: r.id, edit_key: r.edit_key });
    }
    if (name === 'invite_suggest') {
      const o = { id: uuid(), hangout_id: h.id, kind: a.p_kind, day: a.p_day, start_time: a.p_time, label: a.p_label, added_by: a.p_name };
      (d.hangout_options = d.hangout_options || []).push(o); save(d); notify('hangout_options'); return R(o.id);
    }
  }
  window.supabase = {
    createClient() {
      let session = JSON.parse(localStorage.getItem('FAKE_SESSION') || 'null'), cbs = [];
      const authed = () => !!session;
      return {
        auth: {
          getSession: async () => ({ data: { session } }),
          onAuthStateChange: f => { cbs.push(f); return { data: { subscription: { unsubscribe() {} } } }; },
          signInWithPassword: async ({ email, password }) => {
            if (password !== 'pw') return { error: { message: 'bad' } };
            session = { access_token: 'tok', user: { id: UID, email } }; localStorage.setItem('FAKE_SESSION', JSON.stringify(session));
            cbs.forEach(f => f('SIGNED_IN', session)); return { data: { session }, error: null };
          },
          signOut: async () => { session = null; localStorage.removeItem('FAKE_SESSION'); cbs.forEach(f => f('SIGNED_OUT', null)); }
        },
        from: t => q(t, authed), rpc,
        storage: { from: () => ({ upload: async () => ({ error: null }) }) },
        channel() { const c = { h: [], on(ev, f, cb) { c.h.push({ t: f.table, f: cb }); return c; }, subscribe() { chans.push(c); return c; } }; return c; }
      };
    }
  };
})();
