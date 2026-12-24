/* Runs the whole thing on one computer: the site, the server and the shared record.
   node serve.mjs          then open http://localhost:8787
   Settings come from the environment, the same names as on Netlify (see .env.example). The record is kept in ./data. */
import http from "node:http"; import fs from "node:fs/promises"; import path from "node:path"; import {fileURLToPath} from "node:url";
import {handle, tidy} from "./server/desk-server.mjs";
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "docs"), DATA = process.env.DATA || "data", PORT = +process.env.PORT || 8787;
const TYPE = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".pdf": "application/pdf", ".zip": "application/zip", ".json": "application/json"};
/* a folder used as the store: one file for each item */
export function files(dir) {
  const f = k => path.join(dir, encodeURIComponent(k) + ".json");
  return {
    get: k => fs.readFile(f(k), "utf8").then(JSON.parse, () => null),
    set: async (k, v) => { await fs.mkdir(dir, {recursive: true}); const t = f(k) + "." + Math.random().toString(36).slice(2); await fs.writeFile(t, JSON.stringify(v)); await fs.rename(t, f(k)); },
    del: k => fs.rm(f(k), {force: true}),
    list: async p => (await fs.readdir(dir).catch(() => [])).filter(n => n.endsWith(".json")).map(n => decodeURIComponent(n.slice(0, -5))).filter(k => k.startsWith(p))
  };
}
export function start(port = PORT, ctx = {}) {
  const c = {store: files(DATA), env: process.env, now: Date.now, fetch, ...ctx};
  const srv = http.createServer(async (q, a) => {
    const u = new URL(q.url, `http://${q.headers.host || "localhost"}`);
    if (/^\/(api|hook|intake)\//.test(u.pathname)) {
      const b = []; for await (const x of q) b.push(x);
      const r = await handle(new Request(u, {method: q.method, headers: q.headers, body: ["GET", "HEAD"].includes(q.method) ? undefined : Buffer.concat(b)}), {...c, ip: q.socket.remoteAddress});
      a.writeHead(r.status, Object.fromEntries(r.headers)); return a.end(Buffer.from(await r.arrayBuffer()));
    }
    let p = path.normalize(path.join(ROOT, decodeURIComponent(u.pathname))); if (!p.startsWith(ROOT)) { a.writeHead(403); return a.end(); }
    try { if ((await fs.stat(p)).isDirectory()) { if (!u.pathname.endsWith("/")) { a.writeHead(301, {Location: u.pathname + "/"}); return a.end(); } p = path.join(p, "index.html"); } const d = await fs.readFile(p); a.writeHead(200, {"Content-Type": TYPE[path.extname(p)] || "application/octet-stream", "Cache-Control": "no-cache"}); a.end(d); }
    catch { a.writeHead(404, {"Content-Type": "text/plain"}); a.end("Not found"); }
  });
  setInterval(() => tidy(c).catch(() => {}), 36e5).unref();
  return new Promise(ok => srv.listen(port, () => ok(srv)));
}
/* Telegram without a public address: the laptop asks Telegram for new messages, and hands each one to the same server code */
export async function poll(c = {}) {
  const env = {...process.env, TELEGRAM_SECRET: "local-" + Math.random().toString(36)}, x = {store: files(DATA), now: Date.now, fetch, ...c, env: {...env, ...c.env}}, tg = `https://api.telegram.org/bot${x.env.TELEGRAM_TOKEN}/`; let offset = 0;
  const w = await x.fetch(tg + "getWebhookInfo").then(r => r.json()); if (w.ok && w.result.url) return console.log("This bot is already run by a server at", new URL(w.result.url).host);
  console.log("The Telegram bot is running. Press Ctrl and C to stop.");
  for (;;) {
    try {
      const j = await x.fetch(tg + "getUpdates", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({offset, timeout: 25, allowed_updates: ["message", "edited_message", "callback_query"]})}).then(r => r.json());
      if (!j.ok) { console.log("Telegram said:", j.description); if (x.once) return; await new Promise(r => setTimeout(r, 8000)); continue; }
      for (const u of j.result) { offset = u.update_id + 1; await handle(new Request("http://localhost/hook/telegram", {method: "POST", headers: {"X-Telegram-Bot-Api-Secret-Token": x.env.TELEGRAM_SECRET}, body: JSON.stringify(u)}), x); }
      if (x.once) return;
    } catch (e) { console.log("Lost touch with Telegram. Trying again."); if (x.once) throw e; await new Promise(r => setTimeout(r, 5000)); }
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { await start(); console.log(`The outage desk is at http://localhost:${PORT}`); if (!process.env.DESK_KEY) console.log("Set DESK_KEY (8 letters or more) to share one record between devices."); if (process.env.TELEGRAM_TOKEN) poll(); }
