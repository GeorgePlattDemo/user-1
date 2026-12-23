// Public User-1 shell. Only the confirmed fictional budget can reach private Store One.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { verifySubmission, validate, hash } from "./04-home/wood-contract.mjs";
import { guestInput, guestPacket } from "./04-home/guest-play.mjs";
import { requestFor, checkReply } from "./04-home/window-request.mjs";

const route = "/v1/home-1/window-budget";
const types = { html: "text/html", css: "text/css", mjs: "text/javascript", txt: "text/plain" };
const assets = new Map();
for (const file of [
  "index.html", "04-home/app.mjs", "04-home/home.css", "04-home/model.mjs",
  "04-home/example.html", "04-home/example.css", "04-home/example.mjs",
  "04-home/window-request.mjs", "04-home/window-pilot.mjs",
  "04-home/guest.html", "04-home/guest-client.mjs", "04-home/guest-view.mjs",
  "06-custody/intake.html", "06-custody/CUSTODY-CHAIN.txt",
]) {
  let body = readFileSync(new URL(file, import.meta.url), "utf8");
  if (file === "index.html") body = body.replace("<head>", '<head><meta name="home-budget" content="same-origin">');
  assets.set("/" + file, [types[file.split(".").pop()], body]);
}

// Reconstruct the same owner-approved projection before crossing the service boundary.
function sample(job) {
  if (!Array.isArray(job?.units) || !job.units.length || job.units.length > 14 ||
      !/^r[1-9]\d{0,8}$/.test(job.revisionId)) return false;
  const ids = job.units.map(u => u.openingId);
  if (new Set(ids).size !== ids.length || ids.some(id => !/^W-0(0[1-9]|1[0-4])$/.test(id))) return false;
  const upgrades = (job.optionUnits["PV-SB-OPT-TRIPLE"] ?? []).map(id => id.replace("U-", "W-"));
  if (job.catalogHash && !["catalogHash", "stockHash", "envelopeHash"].every(k =>
    typeof job[k] === "string" && /^sha256:[a-f0-9]{64}$/.test(job[k]))) return false;
  return isDeepStrictEqual(job, requestFor(ids, upgrades, Number(job.revisionId.slice(1)),
    job.services.length === 1, job.catalogHash ? job : null));
}

const woodPath = "/v1/home-1/wood-budget";
const guestPlayPath = "/guest/play";
const guestDecidePath = "/guest/decide";

async function readBody(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function askWood(input, transport, token) {
  const body = Buffer.from(JSON.stringify(input));
  const requestHash = hash(input);
  const unresolved = {
    status: "UNRESOLVED", source: "User-1", requestHash,
    jobId: input.definition.manifest.jobId, revision: input.definition.manifest.revision,
    reason: "No verified Store answer. Retry this revision.",
  };
  if (!token) return { code: 503, data: { status: "UNRESOLVED", source: "User-1", reason: "Wood service unavailable" } };
  try {
    const response = await transport("http://store-one.railway.internal:8080" + woodPath, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(4500), body,
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token,
        "X-Wood-Request": requestHash },
    });
    if (response.status !== 200 || !response.headers.get("content-type")?.startsWith("application/json"))
      return { code: 502, data: unresolved };
    const raw = await readBody(response.body, 1048576);
    if (!raw) return { code: 502, data: unresolved };
    const answer = JSON.parse(raw.toString());
    validate(input, answer);
    return { code: 200, data: answer };
  } catch { return { code: 502, data: unresolved }; }
}

async function woodBudget(req, send, transport, token) {
  if (!token) return send(503, { status: "UNRESOLVED", reason: "Wood service unavailable" });
  let input;
  try {
    const body = await readBody(req, 32768);
    if (!body) return send(413);
    input = JSON.parse(body.toString());
    if (!body.equals(Buffer.from(JSON.stringify(input)))) return send(400);
    verifySubmission(input);
  } catch { return send(400); }
  const result = await askWood(input, transport, token);
  return send(result.code, result.data);
}

function loopbackPage(req) {
  const host = req.headers.host || "";
  return req.headers.origin === "http://" + host && /^127\.0\.0\.1:\d{1,5}$/.test(host);
}

async function guestPlay(req, send, transport, token) {
  let play;
  try {
    const body = await readBody(req, 2048);
    if (!body) return send(413);
    play = JSON.parse(body.toString());
    const input = guestInput(play);
    const result = await askWood(input, transport, token);
    if (result.code === 200) return send(200, { input, answer: result.data });
    return send(result.code, { ...result.data, input });
  } catch { return send(400); }
}

async function guestDecide(req, send) {
  try {
    const body = await readBody(req, 1048576);
    if (!body) return send(413);
    const message = JSON.parse(body.toString());
    if (!message || Object.keys(message).length !== 3) return send(400);
    const packet = guestPacket(message.input, message.answer, message.action);
    return send(200, { decision: packet.decision, packet });
  } catch (error) { return send(error.statusCode === 409 ? 409 : 400); }
}

export function homeServer(origin, token, transport = fetch, woodToken = null) {
  if (woodToken !== null && (woodToken === token || !/^[a-f0-9]{64}$/.test(woodToken)))
    throw Error("Invalid wood credential");
  if (!/^https:\/\/[a-z0-9.-]+$/.test(origin) || !/^[0-9a-f]{64}$/.test(token)) throw Error("Missing Project One settings");
  return createServer(async (req, res) => {
    function send(code, data = {}, type = "application/json") {
      res.writeHead(code, {
        "Content-Type": type + "; charset=utf-8", "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": "connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
      });
      res.end(typeof data === "string" ? data : JSON.stringify(data));
    }
    const path = req.url.split("?")[0];
    if (req.method === "GET" || req.method === "HEAD") {
      if (path === "/healthz") return send(200, { service: "user-1" });
      const asset = assets.get(path === "/" ? "/index.html" : path);
      return asset ? send(200, asset[1], asset[0]) : send(404);
    }
    if (![route, woodPath, guestPlayPath, guestDecidePath].includes(req.url) || req.method !== "POST") return send(405);
    const guestRoute = req.url === guestPlayPath || req.url === guestDecidePath;
    if (req.headers.origin !== origin && !(guestRoute && loopbackPage(req))) return send(403);
    if (req.headers["content-type"] !== "application/json") return send(415);
    if (req.url === guestPlayPath) return guestPlay(req, send, transport, woodToken);
    if (req.url === guestDecidePath) return guestDecide(req, send);
    if (req.url === woodPath) return woodBudget(req, send, transport, woodToken);
    let job;
    try {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 8192) return send(413);
        chunks.push(chunk);
      }
      job = JSON.parse(Buffer.concat(chunks).toString());
      if (!sample(job)) return send(400);
    } catch { return send(400); }
    try {
      const r = await transport("http://store-one.railway.internal:8080" + route, {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify(job), redirect: "error", signal: AbortSignal.timeout(4500),
      });
      if (!r.ok) return send(502);
      const receipt = await r.json();
      checkReply(job, receipt);
      return send(200, receipt);
    } catch { return send(502); }
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  homeServer(process.env.PUBLIC_ORIGIN, process.env.WINDOW_TOKEN, fetch, process.env.WOOD_TOKEN).listen(Number(process.env.PORT), "::");
}
