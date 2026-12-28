// HTTP client for a yard. It does not import another repository.
import { hash } from './wood-contract.mjs';
import { readFileSync } from 'node:fs';

const HASH = /^sha256:[a-f0-9]{64}$/;
const STATUSES = new Set(['SUPPORTABLE', 'UNRESOLVED', 'REFUSED', 'UNAVAILABLE']);
const ROOT_KEYS = new Set(['contractVersion', 'jobId', 'revisionId', 'status', 'catalogHash', 'stockHash', 'envelopeHash', 'evaluatedAt', 'refuseCode', 'refuseMessage', 'lines', 'totalUsd', 'priceBasis', 'notes']);
const LINE_KEYS = new Set(['sku', 'qty', 'unitPriceUsd', 'lineTotalUsd', 'modeledWorkMinutes']);

export async function readBody(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export async function replyJSON(response) {
  if (!response.body) return response.json();
  const bytes = await readBody(response.body, 262144);
  if (!bytes || !/^application\/json(?:;|$)/i.test(response.headers.get('content-type'))) throw Error('Invalid yard reply');
  return JSON.parse(bytes.toString());
}

export function validOffer(o) {
  if (!o || typeof o !== 'object' || Object.keys(o).length !== 13 ||
      ![o.id,o.nodeId,o.location,o.packageId,o.revisionId].every(v => typeof v === 'string' && v.length > 0 && v.length <= 96) ||
      !Number.isSafeInteger(o.publication) || o.publication < 1 || typeof o.expiresAt !== 'string' ||
      !o.terms || typeof o.terms !== 'object') return false;
  const t = o.terms;
  return o.method === 'pickup' ? Object.keys(t).length === 4 &&
    ['B01','E01','E07','B08'].every(k => ['priced','included','off'].includes(t[k])) :
    o.method === 'service' && Object.keys(t).length === 2 && typeof t.providerId === 'string' &&
    Array.isArray(t.services) && t.services.every(v => typeof v === 'string');
}

export function loadRefuseCodes() {
  return JSON.parse(readFileSync(new URL('../contracts/store-one/store-contracts-1/refuse-codes-v1.json', import.meta.url), 'utf8')).codes;
}

export function loadYardConfig() {
  return JSON.parse(readFileSync(new URL('./yards.json', import.meta.url), 'utf8')).nodes;
}

// StorePort prices are decimal amounts. Converting a binary product directly
// to cents would reject valid inputs such as 0.29 or accept rounded fractions.
function cents(usd) {
  if (!Number.isFinite(usd) || usd < 0) return null;
  const value = Math.round(usd * 100);
  return Number.isSafeInteger(value) && value / 100 === usd ? value : null;
}

function matchesExtension(qty, unit, amount) {
  if (!Number.isFinite(qty) || qty <= 0 || unit === null || amount === null) return false;
  if (Number.isSafeInteger(qty)) return qty * unit === amount;
  const [digits, exponent = '0'] = String(qty).split('e');
  const scale = (digits.split('.')[1]?.length ?? 0) - Number(exponent);
  return BigInt(digits.replace('.', '')) * BigInt(unit) * 10n ** BigInt(Math.max(0, -scale))
    === BigInt(amount) * 10n ** BigInt(Math.max(0, scale));
}

export function validateStoreAnswer(answer, refuseCodes = loadRefuseCodes()) {
  const errors = [];
  if (!answer || typeof answer !== 'object' || Array.isArray(answer)) return { ok: false, errors: ['type'], answer };
  if (answer.contractVersion !== 'store-answer-v1') errors.push('contractVersion');
  for (const key of ['jobId', 'revisionId', 'evaluatedAt']) {
    if (typeof answer[key] !== 'string' || !answer[key]) errors.push(key);
  }
  if (!STATUSES.has(answer.status)) errors.push('status');
  for (const key of ['catalogHash', 'stockHash', 'envelopeHash']) {
    if (typeof answer[key] !== "string" || !HASH.test(answer[key])) errors.push(key);
  }
  if (!Number.isFinite(Date.parse(answer.evaluatedAt))) errors.push('time');
  if (answer.status === 'SUPPORTABLE' ? "refuseCode" in answer || "refuseMessage" in answer : 'totalUsd' in answer || 'lines' in answer) errors.push('disposition');
  if (answer.priceBasis != null && answer.priceBasis !== 'MODELED') errors.push('priceBasis');
  if (answer.status === 'SUPPORTABLE') {
    if (!Array.isArray(answer.lines) || answer.lines.length < 1) errors.push('lines');
    if (cents(answer.totalUsd) === null) errors.push('totalUsd');
  } else if (typeof answer.refuseCode !== 'string' || !Object.hasOwn(refuseCodes,answer.refuseCode)) {
    errors.push('refuseCode');
  }
  for (const key of Object.keys(answer)) if (!ROOT_KEYS.has(key)) errors.push('extra:' + key);
  if (answer.notes !== undefined && !Array.isArray(answer.notes)) errors.push('notes');
  if (Array.isArray(answer.notes) && answer.notes.some((note) => typeof note !== 'string')) errors.push('notes');
  if (Array.isArray(answer.lines)) {
    let sum = 0;
    for (const line of answer.lines) {
      if (!line || typeof line !== 'object') { errors.push('line'); continue; }
      if (typeof line.sku !== 'string' || !line.sku) errors.push('line.sku');
      if (typeof line.qty !== 'number' || line.qty <= 0 || !Number.isFinite(line.qty)) errors.push('line.qty');
      if ('modeledWorkMinutes' in line && (!Number.isFinite(line.modeledWorkMinutes) || line.modeledWorkMinutes < 0)) errors.push('line.minutes');
      const amount = cents(line.lineTotalUsd);
      if (!matchesExtension(line.qty, cents(line.unitPriceUsd), amount)) errors.push('line.price');
      if (amount !== null) sum += amount;
      for (const key of Object.keys(line)) if (!LINE_KEYS.has(key)) errors.push('line-extra:' + key);
    }
    if (!Number.isSafeInteger(sum) || sum !== cents(answer.totalUsd)) errors.push('lines.total');
  }
  return { ok: errors.length === 0, errors, answer };
}

export async function fanOutWorkPackage(workPackage, options = {}) {
  const nodes = options.nodes?.length ? options.nodes : loadYardConfig();
  const transport = options.transport || fetch;
  const refuseCodes = options.refuseCodes || loadRefuseCodes();
  const timeoutMs = options.timeoutMs || 4500;
  const results = await Promise.all(nodes.map(async (node) => {
    const started = performance.now();
    const base = {
      nodeId: node.nodeId,
      displayName: node.displayName || node.nodeId,
      participationLevel: node.participationLevel || null,
      capability: node.participationLevel || null,
      baseUrl: node.baseUrl,
      ok: false,
      latencyMs: 0,
      error: null,
      httpStatus: null,
      answers: [],
      validation: [],
    };
    if (node.participationLevel === 'OFF' && node.offline !== true && options.honorOff === true) {
      base.error = 'ADMIN_HOLD';
      return base;
    }
    try {
      const response = await transport(node.baseUrl.replace(/\/$/, '') + '/v1/store-answer', {
        method: 'POST',
        redirect: 'error',
        headers: {
          'content-type': 'application/json',
          ...(options.actor ? { authorization: 'Bearer ' + options.actor(node) } : {}),
          ...(options.selectProfile ? { 'x-select-profile': '1' } : {}),
        },
        body: JSON.stringify(workPackage),
        signal: AbortSignal.timeout(timeoutMs),
      });
      base.httpStatus = response.status;
      base.latencyMs = Math.round(performance.now() - started);
      if (!response.ok) {
        base.error = 'HTTP_' + response.status;
        return base;
      }
      const payload = await replyJSON(response);
      const raw = Array.isArray(payload?.answers) ? payload.answers : [payload];
      if (workPackage.schema === 'authorized-work-v2' &&
          (payload?.storePort !== 'StorePort-v2' || payload.nodeId !== node.nodeId ||
           payload.contractVersion !== 'store-node-reply-v1' || !Array.isArray(payload.answers) ||
           typeof payload.displayName !== 'string' || !payload.displayName ||
           !['FULL_CELL','STOCK_AND_CUT','QUOTE_ONLY','SERVICE_PROVIDER','OFF'].includes(payload.participationLevel) ||
           !Array.isArray(payload.offers) || new Set(payload.offers.map(o=>o?.id)).size !== payload.offers.length || !Array.isArray(payload.revisions) || payload.revisions.length !== raw.length ||
           Object.keys(payload).some(k => !['contractVersion','storePort','nodeId','displayName','participationLevel','answers','offers','revisions'].includes(k)) ||
           raw.some(a => a?.priceBasis !== 'MODELED' || !Array.isArray(a.notes)) || raw.length !== workPackage.packages.length ||
           workPackage.packages.some((p,i) => payload.revisions?.[i] !== hash(p) ||
             raw[i]?.jobId !== p.packageId || raw[i]?.revisionId !== p.revisionId))) {
        base.error = 'SUPPLIER_OR_REVISION_MISMATCH';
        return base;
      }
      base.participationLevel = payload?.participationLevel || base.participationLevel;
      base.capability = base.participationLevel;
      base.validation = raw.map(answer => { const {ok, errors} = validateStoreAnswer(answer, refuseCodes); return {ok, errors}; });
      const bad = base.validation.filter((row) => !row.ok);
      base.ok = bad.length === 0 && raw.length > 0;
      if (base.ok) {
        base.answers = raw;
        base.offers = Array.isArray(payload.offers) ? payload.offers : [];
      }
      base.error = bad.length ? 'SCHEMA:' + bad.map((row) => row.errors.join(',')).join(';') : null;
      return base;
    } catch (error) {
      base.latencyMs = Math.round(performance.now() - started);
      base.error = error?.name === 'TimeoutError' ? 'TIMEOUT' : 'OFFLINE';
      return base;
    }
  }));
  return {
    contractVersion: 'whole-home-comparison-v1',
    policy: 'NO_MERGE_NO_AVERAGE',
    generatedAt: new Date().toISOString(),
    count: results.length,
    nodes: results,
  };
}
