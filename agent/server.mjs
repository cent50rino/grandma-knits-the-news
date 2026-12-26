// Grandma's front door, on the Sprite.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { knit, diary, recall } from "./grandma.mjs";

const WEB = new URL("../web/", import.meta.url), PORT = process.env.PORT || 8080;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json" };
const jobs = new Map(), seen = new Map();
let busy = 0, day = "", today = 0;
const HOURLY = 4, DAILY = 60;

const send = (res, code, body, type = "application/json", extra = {}) => { res.writeHead(code, { "content-type": type, "access-control-allow-origin": "*", "x-content-type-options": "nosniff", "cache-control": type.startsWith("font") ? "public, max-age=86400" : "no-cache", ...extra }); res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body)); };
function allowed(ip) {
  const now = Date.now(), d = new Date().toISOString().slice(0, 10);
  if (d !== day) { day = d; today = 0; seen.clear(); }
  const mine = (seen.get(ip) || []).filter((t) => now - t < 3600e3);
  if (busy >= 2) return "One at a time, dear. I only have two hands.";
  if (today >= DAILY) return "My wrists are done for today. Come back tomorrow.";
  if (mine.length >= HOURLY) return "You have had plenty of sweaters. Give me an hour.";
  seen.set(ip, [...mine, now]); today++; return null;
}
async function body(req) { let b = ""; for await (const c of req) { b += c; if (b.length > 4000) throw new Error("too long"); } return JSON.parse(b || "{}"); }

http.createServer(async (req, res) => {
  try {
    const { pathname: p } = new URL(req.url, "http://x");
    if (req.method === "OPTIONS") return send(res, 204, "", "text/plain", { "access-control-allow-headers": "content-type", "access-control-allow-methods": "GET,POST" });
    if (p === "/api/sweaters") return send(res, 200, { sweaters: (await diary("news")).slice(0, 24) });
    if (p.startsWith("/api/sweater/")) { const s = await recall(p.slice(13)); return s ? send(res, 200, s) : send(res, 404, { error: "I never made that one." }); }
    if (p.startsWith("/api/job/")) { const j = jobs.get(p.slice(9)); return j ? send(res, 200, j) : send(res, 404, { error: "I dropped that one behind the sofa. Ask me again." }); }
    if (p === "/api/knit" && req.method === "POST") {
      const about = String((await body(req).catch(() => ({}))).about || "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim();
      if (about.length < 3 || about.length > 200) return send(res, 400, { error: "Tell me one thing, in 3 to 200 letters. Speak up." });
      const no = allowed(req.headers["fly-client-ip"] || req.headers["x-forwarded-for"]?.split(",")[0] || req.socket.remoteAddress);
      if (no) return send(res, 429, { error: no });
      const id = crypto.randomUUID(), job = { steps: [], done: false }; jobs.set(id, job); busy++;
      knit({ about, onStep: (t) => job.steps.push(t) }).then((s) => (job.sweater = s), (e) => { console.error(e); job.error = "I dropped a stitch and lost the lot. Try me again."; }).finally(() => { busy--; job.done = true; setTimeout(() => jobs.delete(id), 600e3); });
      return send(res, 202, { job: id });
    }
    if (req.method !== "GET") return send(res, 405, { error: "No." });
    const f = new URL("." + (p === "/" ? "/index.html" : p), WEB);
    if (!f.href.startsWith(WEB.href)) return send(res, 404, { error: "no" });
    return send(res, 200, await readFile(f), TYPES[extname(f.pathname)] || "application/octet-stream");
  } catch (e) { return send(res, e.code === "ENOENT" || e.code === "EISDIR" ? 404 : 500, { error: "Not in this basket." }); }
}).listen(PORT, () => console.log("grandma is up on", PORT));
