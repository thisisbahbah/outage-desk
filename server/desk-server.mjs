/* The server side of the outage desk: one shared record, the bots, and a door for a payment company's own bot.
   handle(request, {store, env, now, fetch}) answers every address. It knows nothing about the host, so it runs on Netlify or on a laptop.

   store:  get(key) set(key, value) list(prefix) del(key)      values are plain objects
   env:    DESK_KEY            staff type this to open the shared desk (at least 8 letters)
           TELEGRAM_TOKEN      from @BotFather         TELEGRAM_SECRET   any long word; protects the webhook
           WA_TOKEN  WA_PHONE_ID  WA_VERIFY  WA_SECRET  from Meta's app page
           PARTNER_KEY         given to a payment company whose bot sends reports here
   Nothing here can switch anything on the network. It only keeps the record. */
import {createHash, createHmac, timingSafeEqual, randomBytes} from "node:crypto";
import CFG from "../docs/shared/config.js";
import makeDesk from "../docs/shared/desk.js";
import makeReports from "../docs/shared/reports.js";
import makeBot from "../docs/shared/bot.js";
import Channels from "../docs/shared/channels.js";

const D = makeDesk(CFG), R = makeReports(D);
const json = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: {"Content-Type": "application/json", "Cache-Control": "no-store"}});
const sha = s => createHash("sha256").update(String(s)).digest();
/* compares two secrets without giving away, by timing, how much of a guess was right */
const same = (a, b) => !!a && !!b && timingSafeEqual(sha(a), sha(b));
const id = () => randomBytes(12).toString("hex");
const hash = s => sha(s).toString("hex").slice(0, 40);
const pad = t => String(t).padStart(14, "0");

/* ---------- the record: one stored item for each event, never changed ---------- */
const read = new WeakMap();   /* what this running copy has already read, so that it reads each item once */
async function load(store) {
  const root = store.root || store, keys = (await store.list("e/")).sort(), have = read.get(root) || new Map();
  const miss = keys.filter(k => !have.has(k));
  for (let i = 0; i < miss.length; i += 40)
    await Promise.all(miss.slice(i, i + 40).map(async k => { const e = D.clean(await store.get(k)); if (e) have.set(k, e); }));
  const live = new Set(keys); for (const k of [...have.keys()]) if (!live.has(k)) have.delete(k);
  read.set(root, have);
  return {keys, have, state: D.fold([...have.values()])};
}
/* filed under the time it reached here, so a press that comes late, or from a wrong clock, still goes out to every desk */
async function put(store, e, at = e.t) { await store.set(`e/${pad(at)}-${e.id}`, e); return e; }
const event = (k, x, by, now) => { const e = D.clean({id: id(), t: now, by, k, ...x}); if (!e) throw new Error("bad event"); return e; };

/* ---------- what customers may do, whichever channel they come from ---------- */
function customer(store, now, ch) {
  const st = async () => (await load(store)).state;
  return {
    async report(f) {
      const s = await st(); let n; do { n = 100000 + randomBytes(4).readUInt32BE(0) % 900000; } while (s.byR[n]);
      await put(store, event("rep", {kind: f.kind, place: f.place, f: D.PF[f.place] || (D.FN[f.f] ? f.f : ""), neigh: f.neigh, note: f.note, of: f.of || 0, ch, n}, "Customer", now()));
      if (f.kind === "danger") await store.alert?.(n, f.place || "", f.note || "");
      return {n};
    },
    async amend(n, f) { await put(store, event("add", {n, ...f}, "Customer", now())); if (((await st()).byR[n] || {}).kind === "danger") await store.alert?.(n, f.place || "", f.note || ""); },
    async close(n, how) { await put(store, event("done", {n, how}, "Customer", now())); },
    async look(n, pg) { const s = await st(), r = s.byR[n]; return r ? {t: D.told(s, r, now(), pg), off: r.done == null} : null; },
    async news(place, pg) { return D.notices(await st(), now(), pg).filter(x => !place || (x.f === D.PF[place] && !x.part && (!x.area || x.area === place))); }
  };
}

/* ---------- one conversation for each chat; the phone number or chat id is kept only so that we can answer ---------- */
const MONTH = 30 * D.DAY;
/* messages from one chat are handled one at a time, in the order they came: a phone that gets its network back sends several at once.
   Where several copies of this server run side by side (ctx.many), they take turns through the store. */
const lines = new WeakMap(), nap = ms => new Promise(r => setTimeout(r, ms));
function inTurn(ctx, k, f) {
  const r = ctx.store.root || ctx.store, m = lines.get(r) || new Map(), p = (m.get(k) || Promise.resolve()).catch(() => {}).then(ctx.many ? () => across(r, k, f) : f);
  lines.set(r, m); m.set(k, p); p.catch(() => {}).then(() => { if (m.get(k) === p) m.delete(k); }); return p;
}
/* a ticket keeps the order. claim() writes only if nothing is there, so two copies can never both hold the turn, however slow the store is */
async function across(r, k, f) {
  const at = Date.now(), pre = `turn/${hash(k)}/`, mine = pre + pad(at) + "-" + id(), key = `hold/${hash(k)}`; await r.set(mine, {at});
  try {
    for (let i = 0; i < 40; i++) {
      await nap(100); const l = (await r.list(pre)).sort().filter(x => at - +x.slice(pre.length, pre.length + 14) < 15e3); if (l.length && l[0] !== mine) continue;
      if (await r.claim(key, {at: Date.now(), mine})) break; const c = await r.get(key); if (c && Date.now() - c.at > 15e3) await r.del(key);
    }
    return await f();
  } finally { const c = await r.get(key).catch(() => null); if (c && c.mine === mine) await r.del(key).catch(() => {}); await r.del(mine).catch(() => {}); }
}
async function converse(ctx, ch, to, text, key) {
  const k = `c/${ch}/${hash(to)}`, c = (await ctx.store.get(k)) || {s: makeBot(D)({}).fresh(ch), to: String(to), out: []};
  if (c.at && ctx.now() - c.at > (c.s.st === "danger" ? 720 : 30) * D.MIN && c.s.st !== "back") c.s.st = "menu";
  if (c.at && ctx.now() - c.at > 720 * D.MIN) c.s.q = 0; if (c.at && ctx.now() - c.at > 10 * D.MIN) c.s.p = 0;
  const out = await makeBot(D)(customer(ctx.store, ctx.now, ch)).say(c.s, text, key);
  c.at = ctx.now(); await ctx.store.set(k, c); return out;
}
/* if a message could not be saved, forget that it was read, so that the copy Telegram or WhatsApp sends next is not thrown away */
async function once(ctx, mark, ch, u) { try { return await converse(ctx, ch, u.chat, u.text, u.key); } catch (e) { await ctx.store.del(mark).catch(() => {}); throw e; } }
async function sendOut(ctx, ch, to, m) {
  const {env, fetch} = ctx;
  if (ch === "telegram") return fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendMessage`, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(Channels.telegram(to, m))});
  if (ch === "whatsapp") return fetch(`https://graph.facebook.com/${env.WA_VERSION || "v25.0"}/${env.WA_PHONE_ID}/messages`, {method: "POST", headers: {"Content-Type": "application/json", Authorization: `Bearer ${env.WA_TOKEN}`}, body: JSON.stringify(Channels.whatsapp(to, m))});
}
/* once the control room records “customers told”, everyone whose report belongs to that outage gets one message */
async function tellAll(ctx) {
  const s = (await load(ctx.store)).state, bot = makeBot(D)({}); let n = 0;
  for (const k of await ctx.store.list("c/")) {
    const c = await ctx.store.get(k); if (!c) continue;
    if (ctx.now() - (c.at || 0) > MONTH) { await ctx.store.del(k); continue; }
    const r = c.s.last && !c.s.told ? s.byR[c.s.last] : null, o = r && D.evOf(s, r);
    if (!o || o.told == null || (r.done != null && !r.auto)) continue;
    const m = bot.restored(c.s, o, r, ctx.now()), ch = k.split("/")[1];
    if (ch === "chat" || ch === "partner") c.out.push({...m, id: id(), n: r.n, at: ctx.now()}); 
    await ctx.store.set(k, c); n++;
    if (ch === "telegram" || ch === "whatsapp") await sendOut(ctx, ch, c.to, m).catch(() => {});
  }
  return n;
}

/* nobody may flood the desk or the staff phones, and nobody in danger may be turned away.
   A chat may send 60 messages in ten minutes, and an address 300, because many phones on one mobile network share an address.
   A danger report, and the answer to “where is it?”, are always saved. */
const tries = new Map();
function busy(ip, t, max) { if (!ip) return false; const l = (tries.get(ip) || []).filter(x => t - x < 6e5); l.push(t); tries.set(ip, l); if (tries.size > 5000) tries.clear(); return l.length > max; }
function busy1(k, t) { const l = tries.get(k) || [0]; if (t - l[0] < 6e4) return true; tries.set(k, [t]); return false; }
/* contact details are needed only to answer, so they go after 30 days; the marks for messages already read go after three */
export async function tidy(ctx) {
  const t = ctx.now(); let n = 0;
  for (const k of await ctx.store.list("c/")) { const c = await ctx.store.get(k); if (!c || t - (c.at || 0) > MONTH) { await ctx.store.del(k); n++; } }
  for (const k of await ctx.store.list("turn/")) if (t - +k.split("/")[2].slice(0, 14) > D.H) await ctx.store.del(k);
  for (const k of await ctx.store.list("hold/")) { const c = await ctx.store.get(k); if (!c || t - c.at > D.H) await ctx.store.del(k); }
  for (const k of await ctx.store.list("seen/")) { const c = await ctx.store.get(k); if (!c || t - c.at > 3 * D.DAY) await ctx.store.del(k); }
  return n;
}
async function body(req, max = 60000) { const t = await req.text(); if (t.length > max) throw Object.assign(new Error("too big"), {status: 413}); return {raw: t, j: t ? JSON.parse(t) : {}}; }

export async function handle(req, ctx) {
  const url = new URL(req.url), p = url.pathname.replace(/\/+$/, ""), m = req.method, {env, now} = ctx;
  const ip = req.headers.get("x-nf-client-connection-ip") || ctx.ip || "", slow = () => json({error: "Too many messages from here. Please wait ten minutes. " + D.sos(0)}, 429);
  const store = {...ctx.store, root: ctx.store, alert: async (n, place, note) => {
    /* one report can set off four alerts in ten minutes. After thirty alerts from all reports, the phones get one line a minute instead. */
    if (busy("alert " + n, now(), 4)) return; const flood = busy("alerts", now(), 30); if (flood && busy1("flood", now())) return;
    const t = flood ? "More danger reports are arriving. Open the desk now." : `DANGER report ${n}. ${place || "Place to follow"}. ${note}`.trim();
    for (const k of await ctx.store.list("staff/")) { const c = await ctx.store.get(k); if (c) await sendOut(ctx, "telegram", c.to, {t}).catch(() => {}); }
  }};
  const cx = {...ctx, store}, staff = (env.DESK_KEY || "").length >= 8 && same(req.headers.get("x-desk-key"), env.DESK_KEY);
  try {
    if (p === "/api/health") return json({desk: 1, staff: !!env.DESK_KEY, telegram: !!env.TELEGRAM_TOKEN, whatsapp: !!env.WA_TOKEN, partner: !!env.PARTNER_KEY});
    if (p === "/api/public" && m === "GET") { const s = (await load(store)).state, pg = url.searchParams.has("pg"); return json({now: now(), notices: D.notices(s, now(), pg)}); }
    if (p === "/api/report" && m === "POST") {
      const {j} = await body(req, 4000), kind = ["nopower", "danger", "nocredit", "request"].includes(j.kind) ? j.kind : null;
      if (!kind) return json({error: "Say what is wrong."}, 400); if (busy(ip, now(), 300) && kind !== "danger") return slow();
      return json(await customer(store, now, "web").report({kind, place: D.S(j.place, 80), f: j.f, neigh: j.neigh, note: j.note}));
    }
    const look = /^\/api\/report\/(\d{6})$/.exec(p);
    if (look && m === "GET") { const x = await customer(store, now, "web").look(+look[1], url.searchParams.has("pg")); return x ? json(x) : json({error: "No report has that number."}, 404); }
    if (p === "/api/chat") {
      if (m === "POST") { const {j} = await body(req, 4000); if (!/^[a-z0-9]{20,48}$/.test(j.sid || "")) return json({error: "No chat."}, 400); if ((busy("chat " + j.sid, now(), 60) || busy(ip, now(), 300)) && j.key !== "danger" && !makeBot(D).hot(j.text || "") && ((await store.get(`c/chat/${hash(j.sid)}`)) || {s: {}}).s.st !== "danger") return slow(); return json({out: await inTurn(ctx, "chat" + j.sid, () => converse(cx, "chat", j.sid, String(j.text || ""), String(j.key || "").slice(0, 12)))}); }
      const sid = url.searchParams.get("sid") || "", k = `c/chat/${hash(sid)}`, c = /^[a-z0-9]{20,48}$/.test(sid) && await store.get(k); if (!c || !c.out.length) return json({out: []});
      const out = c.out; c.out = []; await store.set(k, c); return json({out: out.map(({t, b, al}) => ({t, b, al}))});
    }
    /* staff only from here to the bots */
    if (p === "/api/events") {
      if (!staff) return json({error: "The desk key is needed."}, 401);
      if (m === "GET") { const {keys, have} = await load(store), since = url.searchParams.get("since") || "";
        /* two events can be filed in the same moment, so the last two minutes are always sent again; the desk ignores what it has */
        const from = since ? "e/" + pad(Math.max(0, +since.slice(2, 16) - 12e4)) : ""; return json({events: keys.filter(k => k > from).map(k => have.get(k)).filter(Boolean), rev: keys[keys.length - 1] || "", now: now()}); }
      if (m === "POST") {
        const {j} = await body(req, 1e6), at = now(), old = new Set([...(await load(store)).have.values()].map(e => e.id)), l = (Array.isArray(j.events) ? j.events : []).slice(0, 500).map(D.clean).filter(e => e && !old.has(e.id));
        D.land(l, at);
        await Promise.all(l.map(e => put(store, e, at)));
        if (l.some(e => e.k === "wipe")) { const w = Math.max(...l.filter(e => e.k === "wipe").map(e => e.t)), {keys, have} = await load(store); for (const k of keys) if (have.has(k) && have.get(k).t < w) await store.del(k); for (const k of await store.list("c/")) await store.del(k); }
        if (l.some(e => e.k === "step" && e.s === "told")) await tellAll(cx);
        return json({ok: l.length});
      }
    }
    if (p === "/api/csv" && m === "GET") {
      if (!staff) return json({error: "The desk key is needed."}, 401);
      const s = (await load(store)).state; return new Response("\ufeff" + R.csv(R.OUT, R.outRows(s.out, now()), R.TIMES.out), {headers: {"Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=\"outages.csv\""}});
    }
    /* ---------- Telegram ---------- */
    if (p === "/hook/telegram" && m === "POST") {
      if (!same(req.headers.get("x-telegram-bot-api-secret-token"), env.TELEGRAM_SECRET)) return json({error: "no"}, 401);
      const u = Channels.readTelegram((await body(req)).j); if (!u || !u.priv) return json({ok: 1});
      return await inTurn(ctx, "tg" + u.chat, async () => {
      if (await store.get(`seen/tg-${u.id}`)) return json({ok: 1}); await store.set(`seen/tg-${u.id}`, {at: now()});
      if (u.cb) await ctx.fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/answerCallbackQuery`, {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({callback_query_id: u.cb})}).catch(() => {});
      /* a member of staff sends “/staff” and the desk key once, to get danger alerts on this phone */
      const w = /^\/staff\s+(\S+)$/.exec(u.text); if (w) { const ok = same(w[1], env.DESK_KEY); if (ok) await store.set(`staff/${hash(u.chat)}`, {to: u.chat}); await sendOut(cx, "telegram", u.chat, {t: ok ? "Danger reports will now come to this phone. Delete the message with the key." : "That key is not right."}); return json({ok: 1}); }
      if (u.ed && !makeBot(D).hot(u.text)) { await sendOut(cx, "telegram", u.chat, Channels.CHANGED); return json({ok: 1}); }
      for (const x of await once(cx, `seen/tg-${u.id}`, "telegram", u)) await sendOut(cx, "telegram", u.chat, x);
      return json({ok: 1});
      });
    }
    /* ---------- WhatsApp ---------- */
    if (p === "/hook/whatsapp") {
      if (m === "GET") return url.searchParams.get("hub.mode") === "subscribe" && same(url.searchParams.get("hub.verify_token"), env.WA_VERIFY) ? new Response(url.searchParams.get("hub.challenge") || "", {headers: {"Content-Type": "text/plain"}}) : json({error: "no"}, 403);
      const {raw, j} = await body(req, 2e5); if (!env.WA_SECRET || !same(req.headers.get("x-hub-signature-256"), "sha256=" + createHmac("sha256", env.WA_SECRET).update(raw).digest("hex"))) return json({error: "no"}, 403);
      for (const w of Channels.readWhatsapp(j)) await inTurn(ctx, "wa" + w.chat, async () => { const k = `seen/wa-${hash(w.id)}`; if (await store.get(k)) return; await store.set(k, {at: now()}); for (const x of await once(cx, k, "whatsapp", w)) await sendOut(cx, "whatsapp", w.chat, x); });
      return json({ok: 1});
    }
    /* ---------- a payment company's bot: it keeps its own customers, and passes only the fault report ---------- */
    if (p.startsWith("/intake/")) {
      if (!same(req.headers.get("x-partner-key"), env.PARTNER_KEY)) return json({error: "The partner key is needed."}, 401);
      const one = /^\/intake\/report\/(\d{6})$/.exec(p); if (one && m === "GET") { const x = await customer(store, now, "partner").look(+one[1]); return x ? json({number: +one[1], status: x.t, open: x.off}) : json({error: "No report has that number."}, 404); }
      if (p === "/intake/chat" && m === "POST") { const {j} = await body(req, 4000); if (!/^[\w-]{4,64}$/.test(j.ref || "")) return json({error: "Send your own reference for this customer as ref."}, 400); return json({ref: j.ref, messages: (await inTurn(ctx, "pay" + j.ref, () => converse(cx, "partner", j.ref, String(j.text || ""), String(j.key || "").slice(0, 12)))).map(x => ({text: x.t, buttons: x.b || [], urgent: x.al}))}); }
      if (p === "/intake/report" && m === "POST") { const {j} = await body(req, 4000), c = customer(store, now, "partner");
        const yn = v => /^(y|yes|true|1)$/i.test(String(v ?? "").trim()) ? "Yes" : /^(n|no|false|0)$/i.test(String(v ?? "").trim()) ? "No" : "";
        const hot = yn(j.danger) === "Yes" || makeBot(D).hot(`${j.place || ""} ${j.note || ""}`), was = j.number ? (await load(store)).state.byR[+j.number] : null; if (j.number && !was) return json({error: "No report has that number."}, 404);
        /* A note goes on the same report. If it tells of danger, and that report was not a danger, or staff have checked or closed it, or it names another place, a new danger report opens, so staff hear of it and must check it. */
        if (j.number && (!hot || (was.kind === "danger" && was.done == null && was.seen == null && (!j.place || !was.place || String(j.place).trim().toLowerCase() === was.place.toLowerCase())))) { await c.amend(+j.number, {place: j.place && was.place && String(j.place).trim().toLowerCase() === was.place.toLowerCase() ? "" : D.S(j.place, 80), f: D.feederIn(D.S(j.place, 80)), note: makeBot(D).part(j.note)}); return json({number: +j.number}); }
        const place = D.S(j.place || (was && was.place) || "", 80), kind = hot ? "danger" : yn(j.credit) === "No" ? "nocredit" : "nopower", r = await c.report({kind, place, f: D.feederIn(place) || (was && !j.place ? was.f : ""), of: +j.number || 0, neigh: yn(j.neighbours) || "Not sure", note: makeBot(D).part(j.note)}), x = await c.look(r.n);
        const at = /^[\w-]{4,64}$/.test(j.ref || "") && kind !== "nocredit" ? `c/partner/${hash(j.ref)}` : ""; /* the first report stays the one that “power is back” answers */
        if (at && !(was && await store.get(at))) { const s = makeBot(D)({}).fresh("partner"); s.last = r.n; await store.set(at, {s, to: j.ref, out: [], at: now()}); }
        return json({number: r.n, status: x.t}); }
      if (p === "/intake/outbox" && m === "GET") { const l = []; for (const k of await store.list("c/partner/")) { const c = await store.get(k); if (c) for (const o of c.out) l.push({id: o.id, ref: c.to, number: o.n, text: o.t, buttons: o.b}); } return json(l); }
      if (p === "/intake/outbox/sent" && m === "POST") { const {j} = await body(req, 20000), ids = new Set(j.ids || []); let n = 0; for (const k of await store.list("c/partner/")) { const c = await store.get(k); if (!c) continue; const b = c.out.length; c.out = c.out.filter(o => !ids.has(o.id)); if (c.out.length !== b) { n += b - c.out.length; await store.set(k, c); } } return json({removed: n}); }
    }
    return json({error: "There is nothing at this address."}, 404);
  } catch (e) { if (e instanceof SyntaxError) return json({error: "That was not JSON."}, 400); if (e.status) return json({error: e.message}, e.status); console.error(e); return json({error: "The server could not do that. Try again."}, 500); }
}

/* yesterday's report as a PDF, sent each morning to staff phones that asked for alerts; see functions/morning.mjs */
export async function morning(ctx, makePdf) {
  const s = (await load(ctx.store)).state, t = ctx.now(), y = D.ymd(t - D.DAY), r = R.R.day.make(s, R.period("day", y, t), t), pdf = makePdf(r); let n = 0;
  for (const k of await ctx.store.list("staff/")) { const c = await ctx.store.get(k); if (!c) continue; const f = new FormData(); f.set("chat_id", String(c.to)); f.set("caption", r.lead); f.set("document", new Blob([pdf], {type: "application/pdf"}), R.file("day", r) + ".pdf"); const q = await ctx.fetch(`https://api.telegram.org/bot${ctx.env.TELEGRAM_TOKEN}/sendDocument`, {method: "POST", body: f}).catch(() => null); if (q && q.ok) n++; }
  await tidy(ctx);
  return {sent: n, lead: r.lead};
}
