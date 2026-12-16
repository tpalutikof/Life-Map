// Tommy's map: notifications and calendar feed.
// Paste this into Supabase > Edge Functions > a function named "map",
// with "Verify JWT" turned OFF (this function checks its own secret and sign-ins).
//
//   POST {type:"tick"}            every 15 minutes from the database schedule: plans and deadlines
//   POST {type:"reply", id}       a friend answered a hangout
//   POST {type:"option", id}      a friend suggested a time or place
//   POST {type:"test"}            from the map, signed in: send a test notification
//   GET  ?cal=TOKEN               your private calendar feed (.ics) for phone calendars

import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const sb = createClient(SB_URL, SB_KEY, { auth: { persistSession: false } });

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

let cfg: Record<string, string> | null = null;
async function conf() {
  if (cfg) return cfg;
  const { data, error } = await sb.from("map_private").select("k,v");
  if (error) throw error;
  cfg = Object.fromEntries((data ?? []).map((r: { k: string; v: string }) => [r.k, r.v]));
  webpush.setVapidDetails(cfg.vapid_subject, cfg.vapid_public, cfg.vapid_private);
  return cfg;
}

/* ---------- time in London ---------- */
export function londonNow(d = new Date()) {
  const f = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(d);
  const g = (k: string) => f.find((x) => x.type === k)!.value;
  return { date: `${g("year")}-${g("month")}-${g("day")}`, mins: +g("hour") * 60 + +g("minute") };
}
export function addDays(day: string, n: number) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
export function londonToUTC(day: string, time = "00:00") {
  const [y, m, d] = day.split("-").map(Number), [hh, mm] = time.split(":").map(Number);
  let t = Date.UTC(y, m - 1, d, hh, mm);
  for (let i = 0; i < 2; i++) {
    const n = londonNow(new Date(t)), [ny, nm, nd] = n.date.split("-").map(Number);
    t -= Date.UTC(ny, nm - 1, nd, Math.floor(n.mins / 60), n.mins % 60) - Date.UTC(y, m - 1, d, hh, mm);
  }
  return new Date(t);
}
const D = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const nice = (day: string) => { const [y, m, d] = day.split("-").map(Number); return `${D[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} ${M[m - 1]}`; };

/* ---------- what's due right now (pure, so it can be tested) ---------- */
type Item = { id: string; sec: string; title?: string; date?: string; time?: string; end?: string; done?: boolean; note?: string; people?: string[] };
type Msg = { key: string; title: string; body: string; url: string };
export function dueNow(items: Item[], now = londonNow()): Msg[] {
  const out: Msg[] = [], today = now.date, tmrw = addDays(today, 1), morning = now.mins >= 8 * 60 + 30, evening = now.mins >= 18 * 60;
  const awake = now.mins >= 7 * 60 + 30 && now.mins < 22 * 60;
  if (!awake) return out;
  for (const e of items.filter((x) => x.sec === "event" && x.date)) {
    const t = e.title || "Plan", at = e.time ? ` at ${e.time}` : "";
    if (e.date === tmrw && evening) out.push({ key: `ev-eve:${e.id}:${e.date}`, title: `Tomorrow: ${t}`, body: `${nice(e.date!)}${at}`, url: "./#calendar" });
    if (e.date === today && morning) out.push({ key: `ev-day:${e.id}:${e.date}`, title: `Today: ${t}`, body: e.time ? `At ${e.time}` : "Have a good one", url: "./#calendar" });
    if (e.date === today && e.time) {
      const [h, m] = e.time.split(":").map(Number), start = h * 60 + m, left = start - now.mins;
      if (left > 0 && left <= 75) out.push({ key: `ev-soon:${e.id}:${e.date}`, title: `${t} soon`, body: `Starts at ${e.time}`, url: "./#calendar" });
    }
  }
  for (const x of items.filter((x) => (x.sec === "todo" || x.sec === "phdtodo") && x.date && !x.done)) {
    const t = x.title || "To-do", phd = x.sec === "phdtodo" ? "PhD: " : "";
    if (x.date === addDays(today, 3) && morning) out.push({ key: `dl3:${x.id}:${x.date}`, title: `${phd}due in 3 days`, body: `${t} (${nice(x.date!)})`, url: x.sec === "phdtodo" ? "./#phd" : "./#home" });
    if (x.date === today && morning) out.push({ key: `dl0:${x.id}:${x.date}`, title: `${phd}due today`, body: t, url: x.sec === "phdtodo" ? "./#phd" : "./#home" });
  }
  return out;
}

/* ---------- calendar feed (pure) ---------- */
const esc = (s: unknown) => String(s ?? "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
const fold = (line: string) => { const out: string[] = []; let s = line; while (s.length > 74) { out.push(s.slice(0, 74)); s = " " + s.slice(74); } out.push(s); return out.join("\r\n"); };
export function buildIcs(items: Item[], nowStamp = stamp(new Date())) {
  const names = new Map(items.filter((x) => x.sec === "people").map((p) => [p.id, p.title || ""]));
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Tommy map//Calendar//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "X-WR-CALNAME:Tommy's map", "X-WR-TIMEZONE:Europe/London", "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H"];
  const from = addDays(londonNow().date, -60);
  for (const e of items.filter((x) => x.sec === "event" && x.date && x.date >= from)) {
    const who = (e.people || []).map((id) => names.get(id)).filter(Boolean).join(", ");
    const desc = [who && `With ${who}`, e.note].filter(Boolean).join("\n");
    L.push("BEGIN:VEVENT", `UID:${e.id}@tommy-map`, `DTSTAMP:${nowStamp}`, `SUMMARY:${esc(e.title || "Plan")}`);
    if (e.time) { const s = londonToUTC(e.date!, e.time); L.push(`DTSTART:${stamp(s)}`, `DTEND:${stamp(new Date(+s + 2 * 36e5))}`); }
    else { L.push(`DTSTART;VALUE=DATE:${e.date!.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${addDays(e.end && e.end > e.date! ? e.end : e.date!, 1).replace(/-/g, "")}`); }
    if (desc) L.push(`DESCRIPTION:${esc(desc)}`);
    L.push("END:VEVENT");
  }
  for (const x of items.filter((x) => (x.sec === "todo" || x.sec === "phdtodo") && x.date && !x.done && x.date >= from)) {
    L.push("BEGIN:VEVENT", `UID:${x.id}@tommy-map-due`, `DTSTAMP:${nowStamp}`, `SUMMARY:${esc((x.sec === "phdtodo" ? "PhD due: " : "Due: ") + (x.title || ""))}`,
      `DTSTART;VALUE=DATE:${x.date!.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${addDays(x.date!, 1).replace(/-/g, "")}`, "TRANSP:TRANSPARENT", "END:VEVENT");
  }
  L.push("END:VCALENDAR");
  return L.map(fold).join("\r\n") + "\r\n";
}

/* ---------- sending ---------- */
async function once(owner: string, key: string) {
  const { error } = await sb.from("push_sent").insert({ owner, key });
  return !error;
}
async function sendTo(owner: string, msg: { title: string; body: string; url: string; tag?: string }) {
  await conf();
  const { data: subs } = await sb.from("push_subs").select("endpoint,p256dh,auth").eq("owner", owner);
  let sent = 0;
  for (const s of subs ?? []) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(msg), { TTL: 6 * 3600, urgency: "normal" });
      sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await sb.from("push_subs").delete().eq("endpoint", s.endpoint);
    }
  }
  return sent;
}
async function itemsOf(owner: string, secs: string[]) {
  const all: Item[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await sb.from("items").select("id,data").eq("owner", owner).in("data->>sec", secs).range(from, from + 999);
    if (error) throw error;
    all.push(...(data ?? []).map((r: { id: string; data: Item }) => ({ ...r.data, id: r.id })));
    if ((data ?? []).length < 1000) break;
  }
  return all;
}
async function tick() {
  const { data } = await sb.from("push_subs").select("owner");
  const owners = [...new Set((data ?? []).map((r: { owner: string }) => r.owner))];
  for (const owner of owners) {
    for (const m of dueNow(await itemsOf(owner, ["event", "todo", "phdtodo"]))) {
      if (await once(owner, m.key)) await sendTo(owner, { title: m.title, body: m.body, url: m.url, tag: m.key });
    }
  }
}
async function onReply(id: string) {
  const { data: r } = await sb.from("hangout_replies").select("id,name,votes,comment,updated_at,hangout_id").eq("id", id).single();
  if (!r) return;
  const { data: h } = await sb.from("hangouts").select("owner,title").eq("id", r.hangout_id).single();
  if (!h || !(await once(h.owner, `reply:${r.id}:${r.updated_at}`))) return;
  const yes = Object.values(r.votes || {}).filter((v) => v === "yes").length;
  await sendTo(h.owner, { title: `${r.name} replied to ${h.title}`, body: r.comment || (yes ? `${yes} option${yes === 1 ? "" : "s"} work for them` : "Tap to see their answer"), url: "./#hangouts", tag: `hang:${r.hangout_id}` });
}
async function onOption(id: string) {
  const { data: o } = await sb.from("hangout_options").select("id,kind,day,start_time,label,added_by,hangout_id").eq("id", id).single();
  if (!o || !o.added_by) return;
  const { data: h } = await sb.from("hangouts").select("owner,title").eq("id", o.hangout_id).single();
  if (!h || !(await once(h.owner, `opt:${o.id}`))) return;
  const what = o.kind === "when" ? `${o.day ? nice(o.day) : ""}${o.start_time ? " at " + String(o.start_time).slice(0, 5) : ""}` : o.label;
  await sendTo(h.owner, { title: `${o.added_by} suggested something`, body: `${what} for ${h.title}`, url: "./#hangouts", tag: `hang:${o.hangout_id}` });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const url = new URL(req.url);
  try {
    const token = url.searchParams.get("cal");
    if (req.method === "GET" && token) {
      const { data: t } = await sb.from("cal_tokens").select("owner").eq("token", token).maybeSingle();
      if (!t) return new Response("Not found", { status: 404 });
      const ics = buildIcs(await itemsOf(t.owner, ["event", "todo", "phdtodo", "people"]));
      return new Response(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-store", "Content-Disposition": 'inline; filename="tommy-map.ics"' } });
    }
    if (req.method !== "POST") return new Response("Tommy's map", { headers: CORS });
    const body = await req.json().catch(() => ({}));
    if (body.type === "test") {
      const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      const { data: u } = await sb.auth.getUser(jwt);
      if (!u?.user) return new Response(JSON.stringify({ error: "sign in" }), { status: 401, headers: { ...CORS, "Content-Type": "application/json" } });
      const n = await sendTo(u.user.id, { title: "Notifications are on", body: "Your map will tell you about replies, plans and deadlines.", url: "./#home" });
      return new Response(JSON.stringify({ sent: n }), { headers: { ...CORS, "Content-Type": "application/json" } });
    }
    const c = await conf();
    if (req.headers.get("x-map-secret") !== c.secret) return new Response("no", { status: 401, headers: CORS });
    if (body.type === "tick") await tick();
    else if (body.type === "reply" && body.id) await onReply(body.id);
    else if (body.type === "option" && body.id) await onOption(body.id);
    return new Response("ok", { headers: CORS });
  } catch (e) {
    console.error(e);
    return new Response("error", { status: 500, headers: CORS });
  }
});
