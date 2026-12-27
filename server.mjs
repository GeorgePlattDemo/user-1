// Public User-1 shell. Only the confirmed fictional budget can reach private Store One.
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { randomBytes, createHmac } from "node:crypto";
import { verifySubmission, validate, hash } from "./04-home/wood-contract.mjs";
import { guestInput, guestPacket } from "./04-home/guest-play.mjs";
import { requestFor, checkReply } from "./04-home/window-request.mjs";
import { openTwin } from "./04-home/twin.mjs";
import { isEnvelope } from "./04-home/envelope.mjs";
import { loadBaseline, publicBaseline, runHelper } from "./04-home/helper.mjs";
import { fanOutWorkPackage, loadYardConfig, readBody, replyJSON, validateStoreAnswer, validOffer } from "./04-home/yard-client.mjs";
import { verifyContractPin } from "./04-home/contract-pin.mjs";
import { validateWorkPackage } from "./04-home/work-package.mjs";
import { buildPreview, sameRevisions, reviewBills } from "./04-home/disclosure.mjs";


verifyContractPin();

const route = "/v1/home-1/window-budget";
const types = { html: "text/html", css: "text/css", mjs: "text/javascript", txt: "text/plain" };
const assets = new Map();
for (const file of [
  "index.html", "04-home/app.mjs", "04-home/home.css", "04-home/model.mjs",
  "04-home/example.html", "04-home/example.css", "04-home/example.mjs",
  "04-home/window-request.mjs", "04-home/window-pilot.mjs",
  "04-home/guest.html", "04-home/guest-client.mjs", "04-home/guest-view.mjs",
  "04-home/intake-live.mjs",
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
    const response = await transport((process.env.WOOD_URL || "http://store-one.railway.internal:8080") + woodPath, {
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
    if (isEnvelope(input)) return send(409, { error: "CONFIRMED_SUBMISSION_REQUIRED", transmitted: false });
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

export function homeServer(origin, token, transport = fetch, woodToken = null, twinFile = ":memory:", extras = {}) {
  if (woodToken !== null && (woodToken === token || !/^[a-f0-9]{64}$/.test(woodToken)))
    throw Error("Invalid wood credential");
  if (!/^https:\/\/[a-z0-9.-]+$/.test(origin) || !/^[0-9a-f]{64}$/.test(token)) throw Error("Missing Project One settings");
  if (typeof twinFile !== "string" || !twinFile) throw Error("Twin store required");
  const twin = openTwin(twinFile);
  const options = extras && typeof extras === 'object' && 'nodes' in extras ? extras : { nodes: [] };
  const contracts = {
    envelope: JSON.parse(readFileSync(new URL('./contracts/store-one/store-contracts-1/envelope-v1.json', import.meta.url),'utf8')),
    codes: JSON.parse(readFileSync(new URL('./contracts/store-one/store-contracts-1/refuse-codes-v1.json', import.meta.url))).codes,
  };
  function nodeList() {
    return options.nodes?.length ? options.nodes : loadYardConfig();
  }
  function chosenNodes(targetNodeIds) {
    if (!Array.isArray(targetNodeIds) || targetNodeIds.length === 0) return null;
    if (targetNodeIds.some((id) => typeof id !== "string" || id.length === 0)) return null;
    if (new Set(targetNodeIds).size !== targetNodeIds.length) return null;
    const known = nodeList();
    const chosen = targetNodeIds.map((id) => known.find((node) => node.nodeId === id));
    if (chosen.some((node) => !node)) return null;
    return chosen.slice().sort((a, b) => a.nodeId < b.nodeId ? -1 : 1);
  }
  function digestFor(revisions, nodes) {
    return hash({ revisions, targets: nodes.map(n => [n.nodeId, n.baseUrl]) });
  }
  const actor = (owner, node) => createHmac('sha256', token).update(JSON.stringify([owner, node.nodeId])).digest('hex');
  const pending = new Map();
  twin.db.exec(`CREATE TABLE IF NOT EXISTS decisions(
    owner TEXT, preview TEXT, package TEXT, supplier TEXT, revision TEXT, decision TEXT, receipt TEXT,
    PRIMARY KEY(owner,preview,package))`);
  const prior = twin.db.prepare('SELECT * FROM decisions WHERE owner=? AND preview=? AND package=?');
  function dropExpired(keepToken) {
    for (const [id, held] of pending)
      if (id !== keepToken && Date.parse(held.expiresAt) <= Date.now()) pending.delete(id);
  }
  function previewFor(ownerId, packageIds, targetNodeIds) {
    dropExpired();
    const preview = buildPreview(twin.export(ownerId, contracts), packageIds, contracts);
    if (preview.unresolved.length) preview.error = 'REQUIREMENTS_UNRESOLVED';
    const nodes = chosenNodes(targetNodeIds);
    const yards = nodes ? nodes.map((node) => ({ nodeId: node.nodeId, displayName: node.displayName || node.nodeId })) : [];
    const ids = yards.map((yard) => yard.nodeId);
    if (!packageIds?.length || preview.missing.length || !nodes) {
      return {
        ...preview, token: null, expiresAt: null, transmitted: false, targetNodeIds: ids, yards,
        ...(packageIds?.length && !preview.missing.length && !nodes ? { error: "TARGET_YARDS_REQUIRED" } : {}),
      };
    }
    const token = randomBytes(16).toString("hex");
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    const previewDigest = digestFor(preview.revisions, nodes);
    pending.set(token, {
      ownerId, packageIds: preview.packageIds, revisions: preview.revisions,
      disclosedRevisions: preview.disclosedRevisions, expiresAt, targetNodeIds: ids, previewDigest,
    });
    return { ...preview, token, expiresAt, transmitted: false, targetNodeIds: ids, yards, previewDigest };
  }
  const server = createServer(async (req, res) => {
    function send(code, data = {}, type = "application/json") {
      res.writeHead(code, {
        "Content-Type": type + "; charset=utf-8", "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": "connect-src 'self'; base-uri 'none'; object-src 'none'",
      });
      res.end(typeof data === "string" ? data : JSON.stringify(data));
    }
    const path = req.url.split("?")[0];
    // The test bearer has one fixed home. Each browser receives an isolated fictional workspace.
    const session = /(?:^|; *)stbDemo=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
    const direct = req.headers.origin === origin && req.headers.authorization === 'Bearer ' + token;
    const owner = direct ? 'home-1' : session && 'demo-' + createHmac('sha256',token).update(session).digest('hex');
    const query = new URL(req.url, 'http://localhost').searchParams;
    if (query.has('owner') || query.has('ownerId')) return send(403, {error:'PREVIEW_REQUIRED',transmitted:false});
    function twinAllowed() {
      return direct || (owner && !req.headers.authorization && (req.method === 'GET' || req.method === 'HEAD' ||
        req.headers.origin === origin || loopbackPage(req)));
    }
    if (path === "/v1/home-1/receipts" && req.method === "GET") {
      if (!twinAllowed()) return send(403);
      return send(200, twin.db.prepare('SELECT preview, revision, decision, receipt FROM decisions WHERE owner=?').all(owner)
        .map(row => row.receipt ? JSON.parse(String(row.receipt)) : { pending: true, token: row.preview, revision: row.revision, offer: JSON.parse(String(row.decision)).offer }));
    }
    if (path === "/v1/home-1/yards" && (req.method === "GET" || req.method === "HEAD")) {
      if (!twinAllowed()) return send(403);
      return send(200, {
        yards: nodeList().map((node) => ({ nodeId: node.nodeId, displayName: node.displayName || node.nodeId })),
      });
    }
    if (path === "/v1/home-1/twin" && (req.method === "GET" || req.method === "HEAD")) {
      if (!twinAllowed()) return send(403);
      return send(200, twin.ensure(owner));
    }
    if (path === "/v1/home-1/twin/export" && (req.method === "GET" || req.method === "HEAD")) {
      if (!twinAllowed()) return send(403);
      return send(200, twin.export(owner, contracts));
    }
    if (path === "/v1/home-1/utility" && (req.method === "GET" || req.method === "HEAD")) {
      if (!twinAllowed()) return send(403);
      const record = twin.ensure(owner);
      return send(200, { connected: false, utility: record.utility || [], decisions: record.utilityDecisions || [], review: reviewBills(record.utility || []) });
    }
    if (req.method === "GET" || req.method === "HEAD") {
      if (path === "/healthz") return send(200, { service: "user-1" });
      if (path === "/v1/home-1/helper/baseline") {
        if (!twinAllowed()) return send(403);
        return send(200, publicBaseline(loadBaseline()));
      }
      const asset = assets.get(path === "/" ? "/index.html" : path);
      if (asset?.[0] === 'text/html' && !session && req.method === 'GET')
        res.setHeader('Set-Cookie', 'stbDemo=' + randomBytes(32).toString('hex') +
          '; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000' + (req.headers.host?.startsWith('127.0.0.1:') ? '' : '; Secure'));
      return asset ? send(200, asset[1], asset[0]) : send(404);
    }
    if (req.method === "POST" && ["/v1/home-1/twin/brace", "/v1/home-1/twin/room", "/v1/home-1/twin/opening", "/v1/home-1/twin/guest", "/v1/home-1/twin/promote"].includes(path)) {
      if (!twinAllowed()) return send(403);
      if (req.headers["content-type"] !== "application/json") return send(415);
      try {
        const body = await readBody(req, 65536);
        if (!body) return send(413);
        const message = JSON.parse(body.toString());
        if (!message || typeof message !== 'object' || Array.isArray(message)) return send(400);
        if ('ownerId' in message || 'owner' in message) return send(403, { error:'OWNER_CONTEXT_REQUIRED', transmitted:false });
        if (path.endsWith("/brace")) return send(200, twin.defineBrace(owner, message));
        if (path.endsWith("/room")) return send(200, twin.saveRoom(owner, message.room));
        if (path.endsWith("/opening")) return send(200, twin.saveOpening(owner, message.opening));
        if (path.endsWith("/guest")) return send(200, twin.saveGuest(message, owner));
        return send(200, twin.promoteGuest(message.guestId, owner));
      } catch (error) {
        return send(error.message === "CONSENT_OR_SCOPE_REQUIRED" ? 409 : 400, { error: error.message });
      }
    }
    if (req.method === "POST" && (path === "/v1/home-1/utility" || path === "/v1/home-1/utility/decision")) {
      if (!twinAllowed()) return send(403);
      if (req.headers["content-type"] !== "application/json") return send(415);
      try {
        const body = await readBody(req, 8192);
        if (!body) return send(413);
        const message = JSON.parse(body.toString());
        if (!message || typeof message !== 'object' || Array.isArray(message)) return send(400);
        if ('ownerId' in message || 'owner' in message) return send(403, { error:'OWNER_CONTEXT_REQUIRED', transmitted:false });
        const record = path.endsWith("/decision")
          ? twin.decideBill(owner, message)
          : twin.addBill(owner, message.bill || message);
        return send(200, { connected: false, utility: record.utility, decisions: record.utilityDecisions || [], review: reviewBills(record.utility) });
      } catch (error) {
        return send(400, { error: error instanceof SyntaxError ? "INVALID_JSON" : error.message });
      }
    }
    if (req.method === "POST" && ["/v1/home-1/fanout", "/v1/home-1/accept", "/v1/home-1/helper", "/v1/home-1/validate"].includes(path)) {
      if (!twinAllowed()) return send(403);
      if (req.headers["content-type"] !== "application/json") return send(415);
      try {
        const body = await readBody(req, 262144);
        if (!body) return send(413);
        const message = JSON.parse(body.toString());
        if (!message || typeof message !== 'object' || Array.isArray(message)) return send(400);
        if ('ownerId' in message || 'owner' in message) return send(403, { error:'OWNER_CONTEXT_REQUIRED', transmitted:false });
        if (path === "/v1/home-1/validate") {
          const exported = twin.export(owner, contracts);
          return send(200, {
            packages: exported.packages.map((pkg) => ({ packageId: pkg.packageId, kind: pkg.kind, ...validateWorkPackage(pkg, contracts) })),
          });
        }
        if (path === "/v1/home-1/fanout") {
          const ownerId = owner;
          if (message.action === "cancel") {
            dropExpired();
            if (pending.get(message.token)?.ownerId === owner) pending.delete(message.token);
            return send(200, { transmitted: false, cancelled: true });
          }
          const packageIds = Array.isArray(message.packageIds) ? message.packageIds : [];
          if (message.action !== "confirm") return send(200, previewFor(ownerId, packageIds, message.targetNodeIds));
          dropExpired(message.token);
          const held = pending.get(message.token);
          if (!held || held.ownerId !== ownerId) return send(409, { error: "PREVIEW_REQUIRED", transmitted: false });
          if (Date.parse(held.expiresAt) <= Date.now()) return send(409, { error: "EXPIRED", transmitted: false });
          const nodes = chosenNodes(message.targetNodeIds);
          if (!nodes) return send(409, { error: "TARGET_YARDS_REQUIRED", transmitted: false });
          const ids = nodes.map((node) => node.nodeId);
          if (JSON.stringify(ids) !== JSON.stringify(held.targetNodeIds)) return send(409, { error: "REVISION_STALE", transmitted: false });
          const preview = buildPreview(twin.export(ownerId, contracts), held.packageIds, contracts);
          if (!sameRevisions(held.revisions, preview.revisions) || !sameRevisions(message.revisions, preview.revisions)) {
            return send(409, { error: "REVISION_STALE", transmitted: false });
          }
          if (digestFor(preview.revisions, nodes) !== held.previewDigest) return send(409, { error: "REVISION_STALE", transmitted: false });
          if (preview.unresolved.length) return send(409, {error:'REQUIREMENTS_UNRESOLVED', transmitted:false});
          const comparison = await fanOutWorkPackage(preview.wire, { nodes, selectProfile: message.selectProfile === true, transport,
            actor: node => actor(ownerId, node) });
          held.offers = new Map();
          for (const node of comparison.nodes) {
            node.offers = (node.offers || []).filter(o => {
              if (!validOffer(o)) return false;
              const answer = node.answers.find(a => a.jobId === o.packageId);
              const revision = held.disclosedRevisions.find(r => r.packageId === o?.packageId);
              const pkg = preview.wire.packages.find(p => p.packageId === o.packageId);
              if (!pkg || (pkg.kind === 'service-referral' ? o.method !== 'service' ||
                  o.terms.providerId !== pkg.definition.providerId || !isDeepStrictEqual(o.terms.services,pkg.definition.services) :
                  pkg.kind !== 'wood-brace' || o.method !== 'pickup')) return false;
              if (!node.ok || !revision || o.schema !== 'store-offer-v2' || o.nodeId !== node.nodeId ||
                  o.revisionId !== answer?.revisionId ||
                  o.physicalRelease !== false || o.approvalRevision !== revision.revision ||
                  answer?.status !== 'SUPPORTABLE' || answer.totalUsd !== o.totalCents / 100 ||
                  !Number.isSafeInteger(o.totalCents) || o.totalCents < 0 || !(Date.parse(o.expiresAt) > Date.now())) return false;
              held.offers.set(JSON.stringify([node.nodeId,o.id]), { offer: o, supplier: node.baseUrl });
              return true;
            });
          }
          return send(200, {
            ...comparison, transmitted: true,
            disclosure: { bytes: preview.bytes, packageIds: preview.packageIds, revisions: preview.revisions },
          });
        }
        if (path === "/v1/home-1/accept") {
          const ownerId = owner;
          if (Object.keys(message).some(k => !['packageId','nodeId','offerId','consent','token','revision'].includes(k)))
            return send(400, {error:'INVALID_DECISION', transmitted:false});
          const { packageId, nodeId, offerId } = message;
          if (![packageId,nodeId,message.token,message.revision].every(v=>typeof v==='string'))
            return send(409,{error:'PREVIEW_REQUIRED',transmitted:false});
          const key = [ownerId, message.token ?? '', packageId ?? ''];
          const previous = prior.get(...key);
          const node = nodeList().find(n => n.nodeId === nodeId);
          let decision, lookupOnly = false;
          if (previous) {
            decision = JSON.parse(String(previous.decision));
            if (message.revision !== previous.revision || offerId !== decision.offer.id || nodeId !== decision.offer.nodeId || message.consent !== true)
              return send(409, { error: "DECISION_CONFLICT", transmitted: false });
            if (previous.receipt) return send(200, JSON.parse(String(previous.receipt)));
            const current = buildPreview(twin.export(owner, contracts), [packageId], contracts);
            lookupOnly = current.unresolved.length > 0 || current.revisions[0]?.revision !== previous.revision ||
              Date.now() >= Math.min(Date.parse(decision.previewExpiresAt), Date.parse(decision.offer.expiresAt));
            if (previous.supplier !== node?.baseUrl) return send(409, { error: "TARGET_YARD", transmitted: false });
          } else {
            const held = pending.get(message.token);
            if (!held || held.ownerId !== ownerId) return send(409, { error: "PREVIEW_REQUIRED", transmitted: false });
            if (Date.parse(held.expiresAt) <= Date.now()) return send(409, { error: "EXPIRED", transmitted: false });
            const fresh = buildPreview(twin.export(ownerId, contracts), held.packageIds, contracts);
            if (!sameRevisions(held.revisions, fresh.revisions)) return send(409, { error: "REVISION_STALE", transmitted: false });
            if (!node || !held.targetNodeIds.includes(nodeId)) return send(409, { error: "TARGET_YARD", transmitted: false });
            if (fresh.unresolved.length) return send(409, {error:'REQUIREMENTS_UNRESOLVED', transmitted:false});
            const selected = held.offers?.get(JSON.stringify([nodeId,offerId]));
            const offer = selected?.offer;
            if (!offer || selected.supplier !== node.baseUrl || offer.nodeId !== nodeId ||
                offer.packageId !== packageId || message.consent !== true || Date.parse(offer.expiresAt) <= Date.now())
              return send(409, { error: "OFFER_REQUIRED", transmitted: false });
            const pkg = fresh.wire.packages.find(p => p.packageId === packageId);
            if (!pkg || hash(pkg) !== offer.approvalRevision ||
                message.revision !== fresh.revisions.find(r => r.packageId === packageId)?.revision)
              return send(409, { error: "REVISION_STALE", transmitted: false });
            decision = { schema: "store-accept-v2", package: pkg, offer, consent: true,
              approvalRevision: offer.approvalRevision, previewExpiresAt: held.expiresAt };
            twin.db.prepare('INSERT INTO decisions VALUES(?,?,?,?,?,?,NULL)').run(...key, node.baseUrl, message.revision, JSON.stringify(decision));
          }
          let response, data;
          try {
            response = await transport(node.baseUrl.replace(/\/$/, "") + "/v1/store-accept", {
            method: "POST", redirect: "error", headers: { "content-type": "application/json",
              authorization: "Bearer " + actor(ownerId, node) },
            body: JSON.stringify(lookupOnly ? { ...decision, lookupOnly: true } : decision), signal: AbortSignal.timeout(8000),
          });
            data = await replyJSON(response);
          } catch { return send(503, {error:'DECISION_PENDING', transmitted:true}); }
          if (!response.ok || !data || typeof data !== 'object') return send(502, {error:'DECISION_PENDING'});
          const { receiptId, offer: returned, approvalRevision, previewExpiresAt, physicalRelease, ...result } = data;
          if (!validateStoreAnswer(result).ok || result.jobId !== packageId || result.revisionId !== decision.package.revisionId)
            return send(409, { error:'BINDING_MISMATCH', transmitted:true });
          if (result.refuseCode && !receiptId && !returned && physicalRelease == null && result.status !== 'SUPPORTABLE') {
            if (!lookupOnly || Date.now() >= Date.parse(decision.previewExpiresAt)) {
              pending.get(message.token)?.offers?.delete(JSON.stringify([nodeId,offerId]));
              twin.db.prepare('DELETE FROM decisions WHERE owner=? AND preview=? AND package=? AND receipt IS NULL').run(...key);
            }
            return send(409, data);
          }
          if (typeof receiptId !== 'string' || !receiptId || data.priceBasis !== 'MODELED' ||
              !Array.isArray(data.notes) || !data.notes.includes('state=RESERVED') || physicalRelease !== false || data.status !== 'SUPPORTABLE' ||
              !isDeepStrictEqual(returned, decision.offer) || approvalRevision !== decision.approvalRevision ||
              previewExpiresAt !== decision.previewExpiresAt || data.jobId !== packageId ||
              !Number.isFinite(data.totalUsd) || data.totalUsd !== decision.offer.totalCents / 100)
            return send(409, { error: "BINDING_MISMATCH", transmitted: true });
          twin.db.prepare('UPDATE decisions SET receipt=? WHERE owner=? AND preview=? AND package=? AND receipt IS NULL')
            .run(JSON.stringify(data), ...key);
          return send(200, JSON.parse(String(prior.get(...key).receipt)));
        }
        const tools = {
          get_home_record: () => twin.ensure(owner),
          update_home_measurement: () => ({
            saved: false,
            ask: "No record changed. Verify the dimensions and units before using the manual save controls in step 1. Those controls save the preset hall or W-002 only.",
          }),
          validate_configurator_spec: () => {
            const exported = twin.export(owner, contracts);
            return exported.packages.map((pkg) => ({ packageId: pkg.packageId, kind: pkg.kind, ...validateWorkPackage(pkg, contracts) }));
          },
          fanout_store_quotes: async (args) => {
            const ids = Array.isArray(args?.targetNodeIds) ? args.targetNodeIds.filter((id) => typeof id === "string" && id) : [];
            if (!ids.length) {
              return {
                transmitted: false, error: "TARGET_YARDS_REQUIRED",
                ask: "Which yards should receive this quote?",
                yards: nodeList().map((node) => ({ nodeId: node.nodeId, displayName: node.displayName || node.nodeId })),
              };
            }
            return previewFor(owner, args.packageIds || [], ids);
          },
          review_utility_bill: () => reviewBills(twin.ensure(owner).utility || []),
          accept_node_offer: async () => ({ transmitted: false, error: "OWNER_CONFIRMATION_REQUIRED", purchase: false }),
          export_work_package: () => twin.export(owner, contracts),
        };
        const answer = await runHelper(message, tools);
        if (answer.tool === "update_home_measurement") answer.status = answer.result.ask;
        return send(200, answer);
      } catch (error) {
        return send(400, { error: error instanceof SyntaxError ? "INVALID_JSON" : error.message });
      }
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
        if (size > 65536) return send(413);
        chunks.push(chunk);
      }
      job = JSON.parse(Buffer.concat(chunks).toString());
      if (isEnvelope(job)) return send(409, { error: "CONFIRMED_SUBMISSION_REQUIRED", transmitted: false });
      if (!sample(job)) return send(400);
    } catch { return send(400); }
    try {
      const r = await transport((process.env.WINDOW_URL || "http://store-one.railway.internal:8080") + route, {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify(job), redirect: "error", signal: AbortSignal.timeout(4500),
      });
      if (!r.ok) return send(502);
      const receipt = await r.json();
      checkReply(job, receipt);
      return send(200, receipt);
    } catch { return send(502); }
  });
  server.on("close", () => { try { twin.close(); } catch { /* already closed */ } });
  return server;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  homeServer(process.env.PUBLIC_ORIGIN, process.env.WINDOW_TOKEN, fetch, process.env.WOOD_TOKEN, process.env.HOME_DB).listen(Number(process.env.PORT), "::");
}
