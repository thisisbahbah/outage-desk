/* Runs the Google Forms script's own selfTest against a small stand-in for Google Sheets. It does not touch Google. */
import test from "node:test"; import assert from "node:assert/strict"; import {execFileSync} from "node:child_process"; import vm from "node:vm";
const zip = new URL("../docs/downloads/google-forms.zip", import.meta.url).pathname;
const read = f => execFileSync("unzip", ["-p", zip, f], {encoding: "utf8"});
class Sheet {
  constructor(n) { this.n = n; this.r = []; }
  getName() { return this.n; } setName(n) { this.n = n; return this; } appendRow(a) { this.r.push([...a]); return this; } getLastRow() { return this.r.length; } getLastColumn() { return Math.max(1, ...this.r.map(x => x.length)); } getMaxRows() { return 1000; } insertRowsAfter() { return this; } setFrozenRows() { return this; } deleteRow(i) { this.r.splice(i - 1, 1); } insertRowAfter() { return this; }
  getDataRange() { return this.getRange(1, 1, Math.max(1, this.r.length), this.getLastColumn()); }
  getRange(a, b, c = 1, d = 1) { const S = this; const g = {getValues: () => Array.from({length: c}, (_, i) => Array.from({length: d}, (_, j) => (S.r[a - 1 + i] || [])[b - 1 + j] ?? "")), getValue: () => g.getValues()[0][0], setValues: v => { v.forEach((x, i) => { const k = a - 1 + i; while (S.r.length <= k) S.r.push([]); x.forEach((y, j) => { S.r[k][b - 1 + j] = y; }); }); return g; }, setValue: v => g.setValues([[v]]), clearContent: () => { for (let i = 0; i < c; i++) if (S.r[a - 1 + i]) S.r[a - 1 + i] = []; while (S.r.length && !S.r.at(-1).some(x => x !== "" && x != null)) S.r.pop(); return g; }}; for (const k of ["setNumberFormat", "setFontWeight", "setWrap", "setBackground", "setFontFamily"]) g[k] = () => g; return g; }
}
test("the Google Forms script passes its own checks, and asks for no meter number", () => {
  const src = read("OMS_Google.gs"), log = [], mail = [], S = {}; let ss;
  const book = {getSheetByName: n => S[n] || null, insertSheet: n => (S[n] = new Sheet(n)), getSheets: () => Object.values(S), getActiveSheet: () => Object.values(S)[0], deleteSheet() {}, getId: () => "id", getUrl: () => "url"}; S.Sheet1 = new Sheet("Sheet1");
  const fmt = (d, z, f) => { const x = new Date(d.getTime() + 36e5).toISOString(); return f.replace("yyyy", x.slice(0, 4)).replace("MM", x.slice(5, 7)).replace("dd", x.slice(8, 10)).replace("HH", x.slice(11, 13)).replace("mm", x.slice(14, 16)).replace("ss", x.slice(17, 19)).replaceAll("'", ""); };
  const c = {SpreadsheetApp: {create: () => (ss = book), openById: () => book, getActiveSpreadsheet: () => book, flush() {}}, Logger: {log: x => log.push(String(x))}, MailApp: {sendEmail: (...a) => mail.push(a)}, LockService: {getScriptLock: () => ({waitLock() {}, releaseLock() {}, tryLock: () => true})}, PropertiesService: {getScriptProperties: () => ({getProperty: k => k === "ALERT_EMAIL" ? "room@example.test" : "id", setProperty() {}, setProperties() {}})}, Utilities: {formatDate: fmt, sleep() {}}, Session: {getScriptTimeZone: () => "Africa/Lagos"}};
  vm.createContext(c); vm.runInContext(src + ";globalThis.G={selfTest,H:{Record:typeof RECORD_HEADERS!=='undefined'?RECORD_HEADERS:[],Reports:CALL_HEADERS}}", c);
  for (const [n, l] of src.matchAll(/getSheetByName\("(\w+)"\)|sheet\("(\w+)"\)/g)) { const k = l || n.match(/"(\w+)"/)[1]; if (!S[k]) S[k] = new Sheet(k); }
  for (const m of src.matchAll(/"(\w+)"\)\.appendRow\((\[[^\]]*\])\)/g)) S[m[1]].appendRow(vm.runInContext(m[2], c)); if (!S.Record.r.length) S.Record.appendRow(c.G.H.Record); if (!S.Reports.r.length) S.Reports.appendRow(c.G.H.Reports);
  const ok = c.G.selfTest(); assert.ok(ok, log.join(" | ")); assert.equal(log.filter(x => x.startsWith("PASS")).length, 8); assert.equal(mail.length, 1); assert.ok(!/addTextItem\(\)\.setTitle\("[^"]*[Mm]eter number/.test(src));
});
