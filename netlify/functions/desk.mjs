/* Netlify's door to the server. The record is kept in Netlify Blobs, one small item for each event. */
import {getStore} from "@netlify/blobs";
import {handle} from "../../server/desk-server.mjs";

export const blobs = name => { const b = getStore({name, consistency: "strong"}); return {
  get: k => b.get(k, {type: "json"}), set: (k, v) => b.setJSON(k, v), claim: (k, v) => b.setJSON(k, v, {onlyIfNew: true}).then(x => x.modified), del: k => b.delete(k),
  list: async prefix => (await b.list({prefix})).blobs.map(x => x.key)}; };
const store = {}; const open = () => store.s || (store.s = blobs("outage-desk"));

export default req => handle(req, {store: open(), env: process.env, now: Date.now, fetch, many: true});
export const config = {path: ["/api/*", "/hook/*", "/intake/*"], rateLimit: {windowSize: 60, windowLimit: 600, aggregateBy: ["ip", "domain"]}};
