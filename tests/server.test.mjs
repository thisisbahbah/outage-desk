/* node --test tests/*.test.mjs        The server, with the chat companies played by a stand-in. Nothing here goes out to the internet. */
import test from "node:test"; import assert from "node:assert/strict"; import {createHmac} from "node:crypto";
import {handle, morning, tidy} from "../server/desk-server.mjs";
import {poll} from "../serve.mjs"; import CFG from "../docs/shared/config.js"; import makeDesk from "../docs/shared/desk.js"; import Out from "../docs/shared/export.js"; import jspdf from "jspdf"; import font from "../docs/live/vendor/font.js";
const D = makeDesk(CFG), T0 = Date.parse("2026-12-23T09:00:00Z");
function desk(extra = {}) {
  const m = new Map(), sent = []; let t = T0;
  const store = {get: async k => m.has(k) ? JSON.parse(m.get(k)) : null, set: async (k, v) => void m.set(k, JSON.stringify(v)), del: async k => void m.delete(k), list: async p => [...m.keys()].filter(k => k.startsWith(p))};
  const env = {DESK_KEY: "test-desk-key", TELEGRAM_TOKEN: "1:x", TELEGRAM_SECRET: "tg-secret", WA_TOKEN: "w", WA_PHONE_ID: "55", WA_VERIFY: "verify-me", WA_SECRET: "wa-secret", PARTNER_KEY: "partner-key", ...extra};
  const ctx = {store, env, now: () => t, fetch: async (u, o) => { sent.push({u: String(u), b: typeof o.body === "string" ? JSON.parse(o.body) : o.body}); return new Response("{\"ok\":true}"); }};
  const call = async (p, o = {}) => { const r = await handle(new Request("https://desk.test" + p, {method: o.b ? "POST" : "GET", ...(o.b ? {body: typeof o.b === "string" ? o.b : JSON.stringify(o.b)} : {}), headers: o.h || {}}), ctx); const x = await r.text(); let j = x; try { j = JSON.parse(x); } catch {} return {s: r.status, j}; };
  const KEY = {"X-Desk-Key": "test-desk-key"}; let n = 0;
  const ev = (k, x) => { t += 1000; return call("/api/events", {h: KEY, b: {events: [{id: `ev-${String(++n).padStart(6, "0")}`, t, by: "Room", k, ...x}]}}); };
  return {m, sent, ctx, call, ev, KEY, go: s => t += s * 1000, now: () => t};
}
const steps = async (d, o) => { for (const [s, x] of [["sent", {}], ["found", {loc: "CDR-P9", cause: "C01"}], ["clear", {}], ["on", {}], ["told", {}]]) { d.go(300); await d.ev("step", {o, s, at: d.now(), ...x}); } };

test("staff pages need the key", async () => { const d = desk(); assert.equal((await d.call("/api/events")).s, 401); assert.equal((await d.call("/api/events", {h: {"X-Desk-Key": "wrong"}})).s, 401); assert.equal((await d.call("/api/events", {h: d.KEY})).s, 200); assert.equal((await desk({DESK_KEY: ""}).call("/api/events", {h: {"X-Desk-Key": ""}})).s, 401); });
test("a customer reports, the room records, the customer sees it", async () => {
  const d = desk(), r = await d.call("/api/report", {b: {kind: "nopower", place: "Cedar Court", neigh: "Yes"}}); assert.match(String(r.j.n), /^\d{6}$/);
  assert.match((await d.call("/api/report/" + r.j.n)).j.t, /checking/); await d.ev("off", {o: "o-aaaa", f: "CDR", type: "feeder", at: T0 - 6e4, kw: 100, cust: 10});
  assert.match((await d.call("/api/report/" + r.j.n)).j.t, /off since 09:59/); const p = (await d.call("/api/public")).j.notices; assert.equal(p.length, 1); assert.ok(p[0].off);
  await steps(d, "o-aaaa"); assert.match((await d.call("/api/report/" + r.j.n)).j.t, /Power came back/); const e = await d.call("/api/events?since=", {h: d.KEY}); assert.equal(e.j.events.length, 7); assert.equal((await d.call("/api/report/999999")).s, 404); });
test("what a customer sends is cleaned", async () => { const d = desk(); await d.call("/api/report", {b: {kind: "danger", place: "<img src=x onerror=alert(1)>", note: "a".repeat(900)}}); const e = (await d.call("/api/events", {h: d.KEY})).j.events[0]; assert.ok(!/[<>]/.test(e.place)); assert.ok(e.note.length <= 160); assert.equal((await d.call("/api/report", {b: {kind: "wipe"}})).s, 400); assert.equal((await d.call("/api/report", {b: "x".repeat(9000)})).s, 413); assert.equal((await d.call("/api/report", {b: "{"})).s, 400); });
test("customers cannot write staff events", async () => { const d = desk(); assert.equal((await d.call("/api/events", {b: {events: [{id: "bad-0001", t: T0, k: "wipe", by: "x"}]}})).s, 401); assert.equal(d.m.size, 0); });
const tg = (d, id, text, key) => d.call("/hook/telegram", {h: {"X-Telegram-Bot-Api-Secret-Token": "tg-secret"}, b: key ? {update_id: id, callback_query: {id: "c" + id, data: key, message: {chat: {id: 7700990077, type: "private"}}}} : {update_id: id, message: {chat: {id: 7700990077, type: "private"}, text}}});
const last = d => d.sent.filter(x => /sendMessage|messages/.test(x.u)).at(-1).b;
test("Telegram: from no light to power back", async () => {
  const d = desk(); assert.equal((await d.call("/hook/telegram", {b: {update_id: 1}})).s, 401);
  await tg(d, 1, "no light"); assert.match(last(d).text, /Which estate/); await tg(d, 2, "Cedar Court"); assert.equal(last(d).reply_markup.inline_keyboard[0].length, 2); await tg(d, 3, "", "y"); await tg(d, 4, "", "y"); assert.match(last(d).text, /report number is \d{6}/);
  const before = d.sent.length; await tg(d, 4, "", "y"); assert.equal(d.sent.length, before, "the same message twice is answered once");
  await d.ev("off", {o: "o-bbbb", f: "CDR", type: "feeder", at: T0 - 6e4, kw: 100, cust: 10}); await steps(d, "o-bbbb"); assert.match(last(d).text, /came back at .* Is your own power back/);
  const c = d.sent.length; await d.ev("note", {x: "hello"}); assert.equal(d.sent.length, c, "told once only"); await tg(d, 5, "", "n"); assert.match(last(d).text, /fault may be near you/); const ev = (await d.call("/api/events", {h: d.KEY})).j.events; assert.equal(ev.filter(e => e.kind === "still").length, 1);
  assert.ok(!JSON.stringify(ev).includes("7700990077"), "no chat id in the record"); });
test("Telegram: danger reaches staff phones, and groups are ignored", async () => {
  const d = desk(); await tg(d, 1, "/staff wrong"); assert.match(last(d).text, /not right/); await tg(d, 2, "/staff test-desk-key"); d.sent.length = 0;
  await d.call("/api/report", {b: {kind: "danger", place: "Olive Way", note: "sparks"}}); assert.match(last(d).text, /^DANGER report \d{6}\. Olive Way\. sparks/);
  d.sent.length = 0; await d.call("/hook/telegram", {h: {"X-Telegram-Bot-Api-Secret-Token": "tg-secret"}, b: {update_id: 9, message: {chat: {id: 5, type: "group"}, text: "hello"}}}); assert.equal(d.sent.length, 0); });
const wa = (d, id, x, secret = "wa-secret") => { const b = JSON.stringify({entry: [{changes: [{value: {messages: [{id, from: "2340000", ...x}]}}]}]}); return d.call("/hook/whatsapp", {b, h: {"X-Hub-Signature-256": "sha256=" + createHmac("sha256", secret).update(b).digest("hex")}}); };
const say = t => ({type: "text", text: {body: t}}), press = i => ({type: "interactive", interactive: {type: "button_reply", button_reply: {id: i}}});
test("WhatsApp: Meta's check, signatures, buttons and lists", async () => {
  const d = desk(); assert.equal((await d.call("/hook/whatsapp?hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=42")).j, 42); assert.equal((await d.call("/hook/whatsapp?hub.mode=subscribe&hub.verify_token=no&hub.challenge=42")).s, 403); assert.equal((await wa(d, "m0", say("hi"), "forged")).s, 403); assert.equal(d.sent.length, 0);
  await wa(d, "m1", say("hi")); assert.equal(last(d).interactive.action.buttons.length, 3); await wa(d, "m2", press("dark")); await wa(d, "m3", say("cedar")); assert.equal(last(d).interactive.type, "list"); assert.ok(last(d).interactive.action.sections[0].rows.length <= 10);
  for (const x of d.sent) if (x.b.interactive) { for (const q of x.b.interactive.action.buttons || []) assert.ok(q.reply.title.length <= 20); for (const q of (x.b.interactive.action.sections || [{rows: []}])[0].rows) assert.ok(q.title.length <= 24); }
  await wa(d, "m4", {type: "interactive", interactive: {type: "list_reply", list_reply: {id: "p0"}}}); await wa(d, "m5", press("n")); assert.match(last(d).text.body, /not a fault/); });
test("a payment company's bot can use the whole conversation, or only report", async () => {
  const d = desk(), h = {"X-Partner-Key": "partner-key"}; assert.equal((await d.call("/intake/outbox")).s, 401);
  const a = await d.call("/intake/report", {h, b: {ref: "cust-1", place: "Cedar Court", credit: "Y", neighbours: "Y"}}); assert.match(String(a.j.number), /^\d{6}$/); assert.match((await d.call("/intake/report/" + a.j.number, {h})).j.status, /checking/);
  const c = await d.call("/intake/chat", {h, b: {ref: "cust-2", text: "there is a wire on the road"}}); assert.ok(c.j.messages[0].urgent);
  await d.ev("off", {o: "o-cccc", f: "CDR", type: "feeder", at: T0 - 6e4, kw: 100, cust: 10}); await d.ev("seen", {n: 1}); await steps(d, "o-cccc"); const o = (await d.call("/intake/outbox", {h})).j; assert.equal(o.length, 1); assert.equal(o[0].ref, "cust-1"); assert.equal(o[0].number, a.j.number);
  assert.equal((await d.call("/intake/outbox/sent", {h, b: {ids: [o[0].id]}})).j.removed, 1); assert.equal((await d.call("/intake/outbox", {h})).j.length, 0);
  const back = await d.call("/intake/chat", {h, b: {ref: "cust-1", text: "yes"}}); assert.match(back.j.messages[0].text, /closed/); });
test("the website chat gets the message too", async () => { const d = desk(), sid = "abcdefghij0123456789abcd"; for (const [text, key] of [["no light"], ["cedar court"], ["", "y"], ["", "u"]]) await d.call("/api/chat", {b: {sid, text, key}}); await d.ev("off", {o: "o-dddd", f: "CDR", type: "feeder", at: T0 - 6e4, kw: 1, cust: 1}); await steps(d, "o-dddd"); const x = await d.call("/api/chat?sid=" + sid); assert.match(x.j.out[0].t, /Is your own power back/); assert.equal((await d.call("/api/chat?sid=" + sid)).j.out.length, 0); });
test("the morning report is a real PDF", async () => { const d = desk(); await tg(d, 1, "/staff test-desk-key"); d.sent.length = 0; const r = await morning(d.ctx, x => Out.pdf(x, jspdf.jsPDF, font).output("arraybuffer")); assert.equal(r.sent, 1); const f = d.sent[0].b.get("document"); assert.match(f.name, /Daily fault report .*\.pdf$/); assert.equal(Buffer.from(await f.arrayBuffer()).subarray(0, 5).toString(), "%PDF-"); });
test("clearing the record clears the chats", async () => { const d = desk(); await tg(d, 1, "no light"); await d.ev("note", {x: "a"}); await d.ev("wipe", {}); assert.deepEqual([...d.m.keys()].filter(k => /^[ce]\//.test(k)).length, 1); });
test("a laptop can run the Telegram bot by asking for messages", async () => { const d = desk(), f = d.ctx.fetch; let asked = 0; await poll({...d.ctx, once: true, env: d.ctx.env, fetch: async (u, o = {}) => { if (/getWebhookInfo/.test(u)) return Response.json({ok: true, result: {url: ""}}); if (/getUpdates/.test(u)) return Response.json({ok: true, result: asked++ ? [] : [{update_id: 5, message: {chat: {id: 7700990077, type: "private"}, text: "no light"}}]}); return f(u, o); }}); assert.match(last(d).text, /Which estate/); });
test("numbers are taken out, floods are stopped, old contact details go", async () => {
  const d = desk(); await d.call("/api/report", {b: {kind: "danger", place: "gate 08031234567", note: "call John on +234 803 123 4567, meter 04111110001, pole 231 at 10:20"}}); const e = (await d.call("/api/events", {h: d.KEY})).j.events[0]; assert.ok(!/\d{7}/.test((e.place + e.note).replace(/\D/g, "x") + e.place + e.note), e.note); assert.match(e.note, /pole 231 at 10:20/);
  const h = {"X-NF-Client-Connection-IP": "9.9.9.9"}; let s = 0; for (let i = 0; i < 45; i++) s = (await d.call("/api/report", {h, b: {kind: "nopower", place: "Cedar Court"}})).s; assert.equal(s, 429);
  await tg(d, 1, "no light"); assert.equal((await d.ctx.store.list("c/")).length, 1); d.go(31 * 86400); assert.equal(await tidy(d.ctx), 1); assert.equal((await d.ctx.store.list("c/")).length, 0); });
test("the bot asks again when the answer is not a place", async () => { const d = desk(); await tg(d, 1, "transformer don explode"); await tg(d, 2, "thank you"); assert.match(last(d).text, /Where is it/); await tg(d, 3, "my meter is 04111110001"); assert.match(last(d).text, /Where is it/); await tg(d, 4, "behind the big hall"); assert.match(last(d).text, /has the location/); const e = (await d.call("/api/events", {h: d.KEY})).j.events; assert.equal(e.filter(x => x.k === "add").length, 1); });
