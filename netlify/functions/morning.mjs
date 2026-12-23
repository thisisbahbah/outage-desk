/* Every morning at 07:00 in Lagos (06:00 UTC): yesterday's report, as a PDF, to the staff phones that sent the bot “/staff KEY”. */
import jspdf from "jspdf";
import font from "../../docs/live/vendor/font.js";
import Out from "../../docs/shared/export.js";
import {morning} from "../../server/desk-server.mjs";
import {blobs} from "./desk.mjs";

export default async () => { const r = await morning({store: blobs("outage-desk"), env: process.env, now: Date.now, fetch}, x => Out.pdf(x, jspdf.jsPDF, font).output("arraybuffer")); console.log("Morning report:", r); };
export const config = {schedule: "0 6 * * *"};
