// Tommy's map: notifications and calendar feed.
// Deployed to Supabase as the Edge Function "map", with "Verify JWT" OFF
// (this function checks its own secret and sign-ins).
//
//   POST {type:"tick"}            every 15 minutes from the database schedule: plans and deadlines
//   POST {type:"reply", id}       a friend answered a hangout
//   POST {type:"option", id}      a friend suggested a time or place
//   POST {type:"test"}            from the map, signed in: send a test notification
//   POST {type:"ext"}             from the map, signed in: events from your iCloud/Outlook calendar links
//   GET  ?cal=TOKEN               your private calendar feed (.ics) for phone calendars
//   POST {type:"sp"|"sp-setup"|"sp-off"|"sp-forget"}  Spotify (signed in)
//   GET  /spotify-callback        where Spotify sends you back after you say yes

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
type Item = { id: string; sec: string; title?: string; date?: string; time?: string; end?: string; done?: boolean; note?: string; people?: string[]; nophone?: boolean; caldue?: boolean; last?: string; every?: number | string; snooze?: string; loc?: string };
type Msg = { key: string; title: string; body: string; url: string };
export function dueNow(items: Item[], now = londonNow()): Msg[] {
  const out: Msg[] = [], today = now.date, tmrw = addDays(today, 1), morning = now.mins >= 8 * 60 + 30, evening = now.mins >= 18 * 60;
  const awake = now.mins >= 7 * 60 + 30 && now.mins < 22 * 60;
  if (!awake) return out;
  for (const e of items.filter((x) => x.sec === "event" && x.date && !isLog(x))) {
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
  // Sunday evening: the week in review, opening the Weeks tab
  const [y0, m0, d0] = today.split("-").map(Number);
  if (new Date(Date.UTC(y0, m0 - 1, d0)).getUTCDay() === 0 && now.mins >= 18 * 60 + 30) out.push({ key: `week:${today}`, title: "Your week in review", body: weekSummary(items, today), url: "./#weeks" });
  return out;
}
export function weekSummary(items: Item[], today: string) {
  const mon = addDays(today, -6), next = addDays(today, 7), bits: string[] = [];
  const wins = items.filter((x) => x.sec === "wins" && x.date && x.date >= mon && x.date <= today).length;
  bits.push(wins ? `${wins} good thing${wins === 1 ? "" : "s"} in the jar` : "Add a good thing from this week");
  // deno-lint-ignore no-explicit-any
  const hob = items.filter((x: any) => x.sec === "event" && x.hobby && x.date && x.date >= mon && x.date <= today).length;
  if (hob) bits.push(`${hob} hobby session${hob === 1 ? "" : "s"}`);
  const plans = items.filter((x) => x.sec === "event" && x.date && x.date > today && x.date <= next).length;
  if (plans) bits.push(`${plans} plan${plans === 1 ? "" : "s"} next week`);
  const evs = items.filter((x) => x.sec === "event" && x.date);
  const due = items.filter((p) => p.sec === "people" && !(p.snooze && p.snooze > today) && !evs.some((e) => e.date! > today && e.people?.includes(p.id))).map((p) => {
    let last = p.last || ""; for (const e of evs) if (e.people?.includes(p.id) && e.date! <= today && e.date! > last) last = e.date!;
    const days = last ? Math.round((Date.UTC(yy(today), mo(today), da(today)) - Date.UTC(yy(last), mo(last), da(last))) / 864e5) : -1;
    return { p, days, every: +(p.every || 21) };
  }).filter((x) => x.days >= x.every).sort((a, b) => b.days / b.every - a.days / a.every);
  if (due[0]) bits.push(`catch up with ${due[0].p.title}`);
  return bits.join(" · ") + ". Tap for your look-back.";
}
const yy = (d: string) => +d.slice(0, 4), mo = (d: string) => +d.slice(5, 7) - 1, da = (d: string) => +d.slice(8, 10);

/* ---------- calendar feed (pure) ---------- */
export const normT = (t = "") => t.toLowerCase().replace(/[^a-z0-9]+/g, "");
// Holidays your phone's calendar already shows: plans named just this are left out of the feed.
const HOLIDAYS = new Set([
  "christmas", "christmasday", "xmas", "xmasday", "christmaseve", "xmaseve", "boxingday", "newyear", "newyearsday", "newyearday", "newyearseve", "newyeareve", "nye",
  "goodfriday", "easter", "eastersunday", "eastermonday", "easterday", "palmsunday", "ashwednesday", "shrovetuesday", "pancakeday", "maundythursday",
  "earlymaybankholiday", "maydaybankholiday", "mayday", "springbankholiday", "summerbankholiday", "bankholiday", "augustbankholiday",
  "valentinesday", "valentines", "mothersday", "motheringsunday", "fathersday", "halloween", "bonfirenight", "guyfawkesnight", "guyfawkes",
  "remembrancesunday", "remembranceday", "armisticeday", "stpatricksday", "stgeorgesday", "standrewsday", "stdavidsday", "burnsnight",
  "clocksgoforward", "clocksgoback", "daylightsavingtimestarts", "daylightsavingtimeends", "britishsummertimebegins", "britishsummertimeends",
  "chinesenewyear", "lunarnewyear", "diwali", "eid", "eidalfitr", "eidaladha", "hanukkah", "chanukah", "yomkippur", "roshhashanah", "passover", "holi",
]);
export const isHoliday = (t = "") => HOLIDAYS.has(normT(t));
export function sameThing(a: string, b: string) { const x = normT(a), y = normT(b); return !!x && !!y && (x === y || (Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x)))); }
const esc = (s: unknown) => String(s ?? "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
const fold = (line: string) => { const out: string[] = []; let s = line; while (s.length > 74) { out.push(s.slice(0, 74)); s = " " + s.slice(74); } out.push(s); return out.join("\r\n"); };
export function buildIcs(items: Item[], nowStamp = stamp(new Date()), already: { date: string; title: string }[] = []) {
  const names = new Map(items.filter((x) => x.sec === "people").map((p) => [p.id, p.title || ""]));
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Tommy map//Calendar//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "X-WR-CALNAME:Tommy's map", "X-WR-TIMEZONE:Europe/London", "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H"];
  const from = addDays(londonNow().date, -60), st = items.find((x) => x.id === "settings");
  for (const e of items.filter((x) => x.sec === "event" && x.date && x.date >= from && !isLog(x) && !x.nophone && !isHoliday(x.title) && !already.some((a) => a.date === x.date && sameThing(a.title, x.title || "")))) {
    const who = (e.people || []).map((id) => names.get(id)).filter(Boolean).join(", ");
    const desc = [who && `With ${who}`, e.note].filter(Boolean).join("\n");
    L.push("BEGIN:VEVENT", `UID:${e.id}@tommy-map`, `DTSTAMP:${nowStamp}`, `SUMMARY:${esc(e.title || "Plan")}`);
    if (e.time) { const s = londonToUTC(e.date!, e.time); L.push(`DTSTART:${stamp(s)}`, `DTEND:${stamp(new Date(+s + 2 * 36e5))}`); }
    else { L.push(`DTSTART;VALUE=DATE:${e.date!.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${addDays(e.end && e.end > e.date! ? e.end : e.date!, 1).replace(/-/g, "")}`); }
    if (desc) L.push(`DESCRIPTION:${esc(desc)}`);
    if (e.loc) L.push(`LOCATION:${esc(e.loc)}`);
    L.push("END:VEVENT");
  }
  for (const x of items.filter((x) => st?.caldue !== false && (x.sec === "todo" || x.sec === "phdtodo") && x.date && !x.done && !x.nophone && x.date >= from)) {
    L.push("BEGIN:VEVENT", `UID:${x.id}@tommy-map-due`, `DTSTAMP:${nowStamp}`, `SUMMARY:${esc((x.sec === "phdtodo" ? "PhD due: " : "Due: ") + (x.title || ""))}`,
      `DTSTART;VALUE=DATE:${x.date!.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${addDays(x.date!, 1).replace(/-/g, "")}`, "TRANSP:TRANSPARENT", "END:VEVENT");
  }
  L.push("END:VCALENDAR");
  return L.map(fold).join("\r\n") + "\r\n";
}


/* ---------- reading other calendars (iCloud, Outlook, Google .ics links) ---------- */
const WINTZ: Record<string, string> = {
  "GMT Standard Time": "Europe/London", "Greenwich Standard Time": "Atlantic/Reykjavik", "UTC": "UTC", "Coordinated Universal Time": "UTC",
  "W. Europe Standard Time": "Europe/Berlin", "Romance Standard Time": "Europe/Paris", "Central Europe Standard Time": "Europe/Budapest",
  "Central European Standard Time": "Europe/Warsaw", "E. Europe Standard Time": "Europe/Chisinau", "GTB Standard Time": "Europe/Athens",
  "Eastern Standard Time": "America/New_York", "Central Standard Time": "America/Chicago", "Mountain Standard Time": "America/Denver",
  "Pacific Standard Time": "America/Los_Angeles", "India Standard Time": "Asia/Kolkata", "China Standard Time": "Asia/Shanghai",
  "Tokyo Standard Time": "Asia/Tokyo", "AUS Eastern Standard Time": "Australia/Sydney",
};
function ianaOf(tz?: string) {
  if (!tz) return "Europe/London";
  const t = tz.replace(/^"|"$/g, "").replace(/^\/[^/]+\/[^/]+\//, "");
  if (WINTZ[t]) return WINTZ[t];
  try { new Intl.DateTimeFormat("en-GB", { timeZone: t }); return t; } catch { return "Europe/London"; }
}
function partsIn(tz: string, d: Date) {
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const g = (k: string) => +f.find((x) => x.type === k)!.value;
  return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"));
}
function zonedToUTC(day: string, time: string, tz: string) {
  const [y, m, d] = day.split("-").map(Number), [hh, mm] = time.split(":").map(Number), want = Date.UTC(y, m - 1, d, hh, mm);
  let t = want;
  for (let i = 0; i < 3; i++) t -= partsIn(tz, new Date(t)) - want;
  return new Date(t);
}
function toLondon(d: Date) { const n = londonNow(d); return { date: n.date, time: `${String(Math.floor(n.mins / 60)).padStart(2, "0")}:${String(n.mins % 60).padStart(2, "0")}` }; }
type Prop = { v: string; p: Record<string, string> };
function unfold(text: string) { return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/\n[ \t]/g, "").split("\n"); }
function parseLine(line: string): [string, Prop] | null {
  let i = 0, q = false;
  for (; i < line.length; i++) { const c = line[i]; if (c === '"') q = !q; else if (c === ":" && !q) break; }
  if (i >= line.length) return null;
  const head = line.slice(0, i), v = line.slice(i + 1), bits = head.split(";"), p: Record<string, string> = {};
  for (const b of bits.slice(1)) { const j = b.indexOf("="); if (j > 0) p[b.slice(0, j).toUpperCase()] = b.slice(j + 1).replace(/^"|"$/g, ""); }
  return [bits[0].toUpperCase(), { v, p }];
}
const untext = (s = "") => s.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1").trim();
type When = { day: string; time: string; allDay: boolean; tz: string; utc: boolean };
function readWhen(pr?: Prop): When | null {
  if (!pr) return null;
  const v = pr.v.trim(), m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
  if (!m) return null;
  const day = `${m[1]}-${m[2]}-${m[3]}`;
  if (!m[4] || pr.p.VALUE === "DATE") return { day, time: "00:00", allDay: true, tz: "Europe/London", utc: false };
  return { day, time: `${m[4]}:${m[5]}`, allDay: false, tz: m[7] ? "UTC" : ianaOf(pr.p.TZID), utc: !!m[7] };
}
function whenKey(w: When) { return w.allDay ? w.day : stamp(zonedToUTC(w.day, w.time, w.tz)); }
function durMs(s?: string) {
  const m = s?.match(/^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
  if (!m) return 0;
  return (((+(m[2] || 0) * 7 + +(m[3] || 0)) * 24 + +(m[4] || 0)) * 60 + +(m[5] || 0)) * 60000 + +(m[6] || 0) * 1000;
}
const DOW: Record<string, number> = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
const dUTC = (day: string) => { const [y, m, d] = day.split("-").map(Number); return Date.UTC(y, m - 1, d); };
const dStr = (t: number) => new Date(t).toISOString().slice(0, 10);
// A hobby session logged with "Did it" is a record, not a plan, so it stays off the phone calendar.
// deno-lint-ignore no-explicit-any
const isLog = (e: any) => !!e.hobby && (e.log || (!e.time && !e.people?.length && !e.note && !e.loc && !e.end && !e.rep));
// Local start days of a repeating event, from its first day, inside [from, to].
export function expandDays(start: string, rrule: string, from: string, to: string) {
  const r: Record<string, string> = {};
  for (const kv of rrule.split(";")) { const [k, v] = kv.split("="); if (k && v) r[k.toUpperCase()] = v; }
  const freq = r.FREQ, iv = Math.max(1, +(r.INTERVAL || 1)), count = r.COUNT ? +r.COUNT : Infinity;
  const until = r.UNTIL ? `${r.UNTIL.slice(0, 4)}-${r.UNTIL.slice(4, 6)}-${r.UNTIL.slice(6, 8)}` : "9999-12-31";
  const byday = (r.BYDAY || "").split(",").filter(Boolean).map((x) => { const m = x.match(/^([+-]?\d+)?(SU|MO|TU|WE|TH|FR|SA)$/); return m ? { n: m[1] ? +m[1] : 0, d: DOW[m[2]] } : null; }).filter(Boolean) as { n: number; d: number }[];
  const bymd = (r.BYMONTHDAY || "").split(",").filter(Boolean).map(Number);
  const out: string[] = [], s0 = dUTC(start), last = Math.min(dUTC(until), dUTC(to));
  let n = 0;
  const take = (t: number) => { if (t < s0) return true; if (t > dUTC(until)) return false; n++; if (n > count) return false; const d = dStr(t); if (d >= from && d <= to) out.push(d); return true; };
  if (freq === "DAILY") { for (let t = s0; t <= last && n < count; t += iv * 864e5) if (!take(t)) break; }
  else if (freq === "WEEKLY") {
    const days = byday.length ? byday.map((x) => x.d) : [new Date(s0).getUTCDay()];
    const wk0 = s0 - ((new Date(s0).getUTCDay() + 6) % 7) * 864e5;
    outer: for (let w = wk0, i = 0; w <= last && i < 3000; w += 7 * iv * 864e5, i++) {
      for (const dd of [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))) { const t = w + ((dd + 6) % 7) * 864e5; if (t > last && t > s0) break outer; if (!take(t)) break outer; }
    }
  } else if (freq === "MONTHLY") {
    const sd = new Date(s0);
    for (let k = 0, i = 0; i < 1200; k += iv, i++) {
      const y = sd.getUTCFullYear(), mo = sd.getUTCMonth() + k, first = Date.UTC(y, mo, 1), dim = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
      if (first > last) break;
      let ts: number[] = [];
      if (byday.length) for (const b of byday) {
        const all: number[] = []; for (let d = 1; d <= dim; d++) { const t = Date.UTC(y, mo, d); if (new Date(t).getUTCDay() === b.d) all.push(t); }
        if (b.n > 0 && all[b.n - 1] != null) ts.push(all[b.n - 1]); else if (b.n < 0 && all[all.length + b.n] != null) ts.push(all[all.length + b.n]); else if (!b.n) ts.push(...all);
      }
      else for (const md of bymd.length ? bymd : [sd.getUTCDate()]) { const d = md < 0 ? dim + md + 1 : md; if (d >= 1 && d <= dim) ts.push(Date.UTC(y, mo, d)); }
      ts = ts.sort((a, b) => a - b);
      let stop = false; for (const t of ts) if (!take(t)) { stop = true; break; }
      if (stop) break;
    }
  } else if (freq === "YEARLY") {
    const sd = new Date(s0);
    for (let k = 0, i = 0; i < 200; k += iv, i++) {
      const y = sd.getUTCFullYear() + k, t = Date.UTC(y, sd.getUTCMonth(), sd.getUTCDate());
      if (t > last) break;
      if (new Date(t).getUTCDate() !== sd.getUTCDate()) continue;
      if (!take(t)) break;
    }
  } else if (start >= from && start <= to) out.push(start);
  return out;
}
export type Ext = { id: string; title: string; date: string; time: string; end?: string; loc?: string; src: string; col?: string; fid?: string };
export function parseIcs(text: string, src: string, from: string, to: string, col?: string): Ext[] {
  const lines = unfold(text), evs: Record<string, Prop | Prop[]>[] = [];
  let cur: Record<string, Prop | Prop[]> | null = null, depth = 0;
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") { cur = {}; depth = 0; continue; }
    if (!cur) continue;
    if (line.startsWith("BEGIN:")) { depth++; continue; }
    if (line.startsWith("END:") && depth) { depth--; continue; }
    if (line === "END:VEVENT") { evs.push(cur); cur = null; continue; }
    if (depth) continue;
    const pl = parseLine(line); if (!pl) continue;
    const [k, v] = pl;
    if (k === "EXDATE") { const a = (cur.EXDATE as Prop[]) || []; for (const one of v.v.split(",")) a.push({ v: one, p: v.p }); cur.EXDATE = a; }
    else cur[k] = v;
  }
  const P = (e: Record<string, Prop | Prop[]>, k: string) => e[k] as Prop | undefined;
  const overrides = new Map<string, Set<string>>();
  for (const e of evs) { const rid = readWhen(P(e, "RECURRENCE-ID")), uid = P(e, "UID")?.v || ""; if (rid) { if (!overrides.has(uid)) overrides.set(uid, new Set()); overrides.get(uid)!.add(whenKey(rid)); } }
  const out: Ext[] = [];
  for (const e of evs) {
    if ((P(e, "STATUS")?.v || "").toUpperCase() === "CANCELLED") continue;
    const s = readWhen(P(e, "DTSTART")); if (!s) continue;
    const en = readWhen(P(e, "DTEND")), uid = P(e, "UID")?.v || Math.random().toString(36);
    const title = untext(P(e, "SUMMARY")?.v) || "Busy", loc = untext(P(e, "LOCATION")?.v) || undefined;
    let span = 0;
    if (en) span = s.allDay ? dUTC(en.day) - dUTC(s.day) : +zonedToUTC(en.day, en.time, en.tz) - +zonedToUTC(s.day, s.time, s.tz);
    else if (P(e, "DURATION")) span = durMs(P(e, "DURATION")!.v);
    const ex = new Set(((e.EXDATE as Prop[]) || []).map((x) => { const w = readWhen(x); return w ? whenKey(w) : ""; }));
    const rr = P(e, "RRULE")?.v, isOverride = !!P(e, "RECURRENCE-ID");
    const pad = 2, lo = addDays(from, -pad), hi = addDays(to, pad);
    const days = rr && !isOverride ? expandDays(s.day, rr, lo, hi) : [s.day];
    for (const day of days) {
      const w: When = { ...s, day }, key = whenKey(w);
      if (rr && !isOverride && (ex.has(key) || overrides.get(uid)?.has(key))) continue;
      let date: string, time = "", end: string | undefined;
      if (s.allDay) { date = day; const last = dStr(dUTC(day) + Math.max(864e5, span) - 864e5); if (last > day) end = last; }
      else { const st = zonedToUTC(day, s.time, s.tz), L = toLondon(st); date = L.date; time = L.time; const E = toLondon(new Date(+st + Math.max(0, span - 60000))); if (E.date > date) end = E.date; }
      if ((end || date) < from || date > to) continue;
      out.push({ id: `x-${src}-${(uid + key).replace(/[^\w-]/g, "").slice(-40)}`, title, date, time, end, loc, src, col });
    }
  }
  return out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}
async function extEvents(owner: string) {
  const { data: feeds } = await sb.from("cal_feeds").select("id,name,url,color").eq("owner", owner);
  const now = londonNow().date, from = addDays(now, -45), to = addDays(now, 200);
  const res = { feeds: [] as { id: string; ok: boolean; n: number; err?: string }[], events: [] as Ext[] };
  await Promise.all((feeds ?? []).map(async (f: { id: string; name: string; url: string; color?: string }) => {
    try {
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 12000);
      const r = await fetch(f.url.replace(/^webcal:/i, "https:"), { signal: ctl.signal, headers: { "User-Agent": "TommyMap/1.0", Accept: "text/calendar,*/*" } });
      clearTimeout(timer);
      if (!r.ok) throw new Error(`the link answered ${r.status}`);
      const txt = await r.text();
      if (!txt.includes("BEGIN:VCALENDAR")) throw new Error("that link isn't a calendar file");
      const ev = parseIcs(txt, f.id.slice(0, 8), from, to, f.color);
      res.events.push(...ev.map((e) => ({ ...e, src: f.name, fid: f.id })));
      res.feeds.push({ id: f.id, ok: true, n: ev.length });
    } catch (e) { res.feeds.push({ id: f.id, ok: false, n: 0, err: String((e as Error).message || e) }); }
  }));
  return res;
}

/* ---------- Spotify: your own Spotify app, your plays saved every 15 minutes ---------- */
const SP_CB = `${SB_URL}/functions/v1/map/spotify-callback`;
const SP_SCOPES = "user-read-recently-played user-top-read user-read-currently-playing";
// deno-lint-ignore no-explicit-any
type J = any;
type SpRow = { owner: string; client_id: string; client_secret: string; refresh_token?: string | null; access_token?: string | null; expires_at?: string | null; state?: string | null; back?: string | null; cursor?: number | null; status?: string | null; synced_at?: string | null };
const pic = (imgs: J[] | undefined) => (imgs ?? [])[1]?.url ?? (imgs ?? [])[0]?.url ?? null;
async function spToken(r: SpRow, body: Record<string, string>) {
  const res = await fetch("https://accounts.spotify.com/api/token", { method: "POST", headers: { Authorization: "Basic " + btoa(`${r.client_id}:${r.client_secret}`), "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(j.error_description || j.error || `token ${res.status}`), { code: j.error });
  return j as { access_token: string; refresh_token?: string; expires_in: number };
}
async function spAccess(r: SpRow) {
  if (r.access_token && r.expires_at && +new Date(r.expires_at) > Date.now() + 60000) return r.access_token;
  if (!r.refresh_token) throw new Error("not connected");
  try {
    const t = await spToken(r, { grant_type: "refresh_token", refresh_token: r.refresh_token });
    const up = { access_token: t.access_token, expires_at: new Date(Date.now() + t.expires_in * 1000).toISOString(), refresh_token: t.refresh_token || r.refresh_token, status: "ok" };
    await sb.from("spotify").update(up).eq("owner", r.owner); Object.assign(r, up);
    return t.access_token;
  } catch (e) {
    if ((e as { code?: string }).code === "invalid_grant") { await sb.from("spotify").update({ status: "reconnect", access_token: null }).eq("owner", r.owner); r.status = "reconnect"; }
    throw e;
  }
}
async function spGet(r: SpRow, path: string): Promise<J> {
  const res = await fetch("https://api.spotify.com/v1" + path, { headers: { Authorization: "Bearer " + await spAccess(r) } });
  if (res.status === 204) return null;
  if (!res.ok) throw new Error(`Spotify said ${res.status} for ${path.split("?")[0]}`);
  return res.json();
}
async function spSync(r: SpRow) {
  const j = await spGet(r, `/me/player/recently-played?limit=50${r.cursor ? `&after=${r.cursor}` : ""}`);
  const items: J[] = j?.items ?? [];
  if (items.length) {
    const rows = items.filter((it) => it.track).map((it) => ({ owner: r.owner, played_at: it.played_at, track_id: it.track.id, track: it.track.name, artist: it.track.artists?.[0]?.name ?? "", artist_id: it.track.artists?.[0]?.id ?? null, album: it.track.album?.name ?? null, img: pic(it.track.album?.images), ms: it.track.duration_ms ?? 0 }));
    await sb.from("sp_plays").upsert(rows, { onConflict: "owner,played_at", ignoreDuplicates: true });
  }
  const cur = j?.cursors?.after ? +j.cursors.after : r.cursor ?? null;
  await sb.from("spotify").update({ cursor: cur, synced_at: new Date().toISOString() }).eq("owner", r.owner);
  r.cursor = cur;
  return items.length;
}
async function spStats(owner: string) {
  const { data: r } = await sb.from("spotify").select("*").eq("owner", owner).maybeSingle();
  if (!r?.refresh_token) return { connected: false, setup: !!r?.client_id, reconnect: r?.status === "reconnect" };
  const out: J = { connected: true };
  try { await spSync(r); } catch (e) { out.err = String((e as Error).message); }
  if (r.status === "reconnect") return { connected: false, setup: true, reconnect: true };
  const [now, ta, tt, st] = await Promise.all([
    spGet(r, "/me/player/currently-playing").catch(() => null),
    spGet(r, "/me/top/artists?time_range=short_term&limit=12").catch(() => null),
    spGet(r, "/me/top/tracks?time_range=short_term&limit=10").catch(() => null),
    sb.rpc("sp_stats", { p_owner: owner }).then((x) => x.data),
  ]);
  const t = now?.item;
  out.now = t ? { playing: !!now.is_playing, track: t.name, artist: (t.artists ?? []).map((a: J) => a.name).join(", "), img: pic(t.album?.images), url: t.external_urls?.spotify } : null;
  out.topArtists = (ta?.items ?? []).map((a: J) => ({ name: a.name, img: pic(a.images), url: a.external_urls?.spotify }));
  out.topTracks = (tt?.items ?? []).map((x: J) => ({ name: x.name, artist: (x.artists ?? []).map((a: J) => a.name).join(", "), img: pic(x.album?.images), url: x.external_urls?.spotify }));
  return { ...out, ...(st || {}), synced: new Date().toISOString() };
}
async function spSetup(owner: string, body: J) {
  const state = crypto.randomUUID(), up: J = { owner, state, back: String(body.back || "").slice(0, 300), updated_at: new Date().toISOString() };
  if (body.id && body.secret) { up.client_id = String(body.id).trim(); up.client_secret = String(body.secret).trim(); }
  const { data: ex } = await sb.from("spotify").select("client_id").eq("owner", owner).maybeSingle();
  const cid = up.client_id || ex?.client_id;
  if (!cid) throw new Error("Add your Spotify app's Client ID and secret first");
  const { error } = await sb.from("spotify").upsert(up);
  if (error) throw error;
  return { url: "https://accounts.spotify.com/authorize?" + new URLSearchParams({ client_id: cid, response_type: "code", redirect_uri: SP_CB, scope: SP_SCOPES, state, show_dialog: "true" }) };
}
async function spCallback(url: URL) {
  const state = url.searchParams.get("state") || "", code = url.searchParams.get("code"), err = url.searchParams.get("error");
  const { data: r } = state ? await sb.from("spotify").select("*").eq("state", state).maybeSingle() : { data: null };
  const back = r?.back && /^https:\/\/[^\s]+$/.test(r.back) ? r.back : "https://tpalutikof.github.io/Life-Map/";
  const go = (q: string) => new Response(null, { status: 302, headers: { Location: back.split("#")[0] + "#home?spotify=" + q } });
  if (!r) return go("expired");
  if (err || !code) return go(err === "access_denied" ? "cancelled" : "error");
  try {
    const t = await spToken(r, { grant_type: "authorization_code", code, redirect_uri: SP_CB });
    await sb.from("spotify").update({ access_token: t.access_token, refresh_token: t.refresh_token, expires_at: new Date(Date.now() + t.expires_in * 1000).toISOString(), state: null, status: "ok", cursor: null }).eq("owner", r.owner);
    return go("ok");
  } catch (e) { console.error(e); return go("error"); }
}

/* ---------- Letterboxd: your public diary feed ---------- */
const xmlText = (s = "") => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").trim();
export function parseLetterboxd(xml: string) {
  const out: J[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const it = m[1], tag = (t: string) => { const x = it.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return x ? xmlText(x[1]) : ""; };
    const title = tag("letterboxd:filmTitle"); if (!title) continue;
    const desc = tag("description"), img = desc.match(/<img[^>]+src="([^"]+)"/)?.[1] || null, review = desc.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    out.push({ title, year: tag("letterboxd:filmYear"), rating: tag("letterboxd:memberRating") ? +tag("letterboxd:memberRating") : null, date: tag("letterboxd:watchedDate") || null, rewatch: tag("letterboxd:rewatch") === "Yes", liked: tag("letterboxd:memberLike") === "Yes", img, link: tag("link"), review: /^Watched on /.test(review) ? "" : review.slice(0, 280) });
  }
  return out;
}
async function letterboxd(user: string) {
  if (!/^[A-Za-z0-9_]{1,40}$/.test(user)) throw new Error("That doesn't look like a Letterboxd username");
  const r = await fetch(`https://letterboxd.com/${user}/rss/`, { headers: { "User-Agent": "Mozilla/5.0 (compatible; MapApp/1.0)", Accept: "application/rss+xml,text/xml,*/*" } });
  if (r.status === 404) throw new Error("Letterboxd can't find that username");
  if (!r.ok) throw new Error(`Letterboxd answered ${r.status}`);
  return { films: parseLetterboxd(await r.text()) };
}

/* ---------- Zotero: recent papers in your library ---------- */
async function zotero(uid: string, key: string, readTag = "") {
  if (!/^\d{1,12}$/.test(uid)) throw new Error("Your Zotero user ID is the number on zotero.org/settings/keys");
  const out: J[] = [], since = Date.now() - 400 * 864e5;
  for (let start = 0; start < 1000; start += 100) {
    const r = await fetch(`https://api.zotero.org/users/${uid}/items/top?format=json&sort=dateAdded&direction=desc&limit=100&start=${start}`, { headers: { "Zotero-API-Key": key, "Zotero-API-Version": "3" } });
    if (r.status === 403) throw new Error("Zotero said no: check the key can read your library");
    if (!r.ok) throw new Error(`Zotero answered ${r.status}`);
    const page: J[] = await r.json();
    for (const it of page) {
      const d = it.data || {};
      if (["attachment", "note", "annotation"].includes(d.itemType)) continue;
      const cr = (d.creators || []).filter((c: J) => c.creatorType === "author" || !c.creatorType);
      const first = cr[0] ? (cr[0].lastName || cr[0].name || "") : "";
      out.push({ key: it.key, title: d.title || "Untitled", who: first ? first + (cr.length > 2 ? " et al." : cr.length === 2 ? " & " + (cr[1].lastName || cr[1].name || "") : "") : "", year: (d.date || "").match(/\d{4}/)?.[0] || "", type: d.itemType, added: (d.dateAdded || "").slice(0, 10), pub: d.publicationTitle || "", tags: (d.tags || []).map((t: J) => t.tag), url: it.links?.alternate?.href || "", doi: d.DOI || "", read: readTag ? (d.tags || []).some((t: J) => t.tag.toLowerCase() === readTag.toLowerCase()) : undefined });
    }
    if (page.length < 100 || +new Date(page[page.length - 1]?.data?.dateAdded || 0) < since) break;
  }
  return { papers: out };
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
    for (const m of dueNow(await itemsOf(owner, ["event", "todo", "phdtodo", "wins", "people"]))) {
      if (await once(owner, m.key)) await sendTo(owner, { title: m.title, body: m.body, url: m.url, tag: m.key });
    }
  }
  const { data: sps } = await sb.from("spotify").select("*").not("refresh_token", "is", null);
  for (const r of sps ?? []) await spSync(r).catch((e) => console.error("spotify", r.owner, e));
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
    if (req.method === "GET" && url.pathname.endsWith("/spotify-callback")) return await spCallback(url);
    if (req.method === "GET" && token) {
      const { data: t } = await sb.from("cal_tokens").select("owner").eq("token", token).maybeSingle();
      if (!t) return new Response("Not found", { status: 404 });
      const ext = await extEvents(t.owner).catch(() => ({ events: [] as Ext[] }));
      const ics = buildIcs(await itemsOf(t.owner, ["event", "todo", "phdtodo", "people", "settings"]), undefined, ext.events);
      return new Response(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-store", "Content-Disposition": 'inline; filename="tommy-map.ics"' } });
    }
    if (req.method !== "POST") return new Response("Tommy's map", { headers: CORS });
    const body = await req.json().catch(() => ({}));
    if (["test", "ext", "sp", "sp-setup", "sp-off", "sp-forget", "lb", "zot"].includes(body.type)) {
      const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
      const { data: u } = await sb.auth.getUser(jwt);
      if (!u?.user) return new Response(JSON.stringify({ error: "sign in" }), { status: 401, headers: { ...CORS, "Content-Type": "application/json" } });
      const J = (x: unknown, st = 200) => new Response(JSON.stringify(x), { status: st, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
      try {
        if (body.type === "sp") return J(await spStats(u.user.id));
        if (body.type === "lb") return J(await letterboxd(String(body.user || "")));
        if (body.type === "zot") return J(await zotero(String(body.uid || ""), String(body.key || ""), String(body.read || "")));
        if (body.type === "sp-setup") return J(await spSetup(u.user.id, body));
        if (body.type === "sp-off") { await sb.from("spotify").update({ refresh_token: null, access_token: null, status: "off" }).eq("owner", u.user.id); return J({ ok: true }); }
        if (body.type === "sp-forget") { await sb.from("sp_plays").delete().eq("owner", u.user.id); await sb.from("spotify").delete().eq("owner", u.user.id); return J({ ok: true }); }
      } catch (e) { return J({ error: String((e as Error).message || e) }, 400); }
      if (body.type === "ext") return new Response(JSON.stringify(await extEvents(u.user.id)), { headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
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
