// HTTP client for a yard. It does not import another repository.
import { hash } from './wood-contract.mjs';
import { readFileSync } from 'node:fs';

const HASH = /^sha256:[a-f0-9]{64}$/;
const STATUSES = new Set(['SUPPORTABLE', 'UNRESOLVED', 'REFUSED', 'UNAVAILABLE']);
const ROOT_KEYS = new Set(['contractVersion', 'jobId', 'revisionId', 'status', 'catalogHash', 'stockHash', 'envelopeHash', 'evaluatedAt', 'refuseCode', 'refuseMessage', 'lines', 'totalUsd', 'priceBasis', 'notes']);
const LINE_KEYS = new Set(['sku', 'qty', 'unitPriceUsd', 'lineTotalUsd', 'modeledWorkMinutes']);

export function loadRefuseCodes() {
  return JSON.parse(readFileSync(new URL('../contracts/store-one/store-contracts-1/refuse-codes-v1.json', import.meta.url), 'utf8')).codes;
}

export function loadYardConfig() {
  return JSON.parse(readFileSync(new URL('./yards.json', import.meta.url), 'utf8')).nodes;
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
    if (!HASH.test(answer[key] || '')) errors.push(key);
  }
  if (answer.priceBasis != null && answer.priceBasis !== 'MODELED') errors.push('priceBasis');
  if (answer.status === 'SUPPORTABLE') {
    if (!Array.isArray(answer.lines) || answer.lines.length < 1) errors.push('lines');
    if (typeof answer.totalUsd !== 'number' || !Number.isFinite(answer.totalUsd)) errors.push('totalUsd');
  } else if (typeof answer.refuseCode !== 'string' || !refuseCodes[answer.refuseCode]) {
    errors.push('refuseCode');
  }
  for (const key of Object.keys(answer)) if (!ROOT_KEYS.has(key)) errors.push('extra:' + key);
  if (Array.isArray(answer.notes) && answer.notes.some((note) => typeof note !== 'string')) errors.push('notes');
  if (Array.isArray(answer.lines)) {
    for (const line of answer.lines) {
      if (!line || typeof line !== 'object') { errors.push('line'); continue; }
      if (typeof line.sku !== 'string' || !line.sku) errors.push('line.sku');
      if (typeof line.qty !== 'number' || line.qty < 0 || !Number.isFinite(line.qty)) errors.push('line.qty');
      if (typeof line.unitPriceUsd !== 'number' || typeof line.lineTotalUsd !== 'number') errors.push('line.price');
      for (const key of Object.keys(line)) if (!LINE_KEYS.has(key)) errors.push('line-extra:' + key);
    }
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
      const payload = await response.json();
      const raw = Array.isArray(payload?.answers) ? payload.answers : [payload];
      if (workPackage.schema === 'authorized-work-v2' &&
          (payload?.storePort !== 'StorePort-v2' || payload.nodeId !== node.nodeId ||
           payload.contractVersion !== 'store-node-reply-v1' || raw.length !== workPackage.packages.length ||
           workPackage.packages.some((p,i) => payload.revisions?.[i] !== hash(p) ||
             raw[i]?.jobId !== p.packageId || raw[i]?.revisionId !== p.revisionId))) {
        base.error = 'SUPPLIER_OR_REVISION_MISMATCH';
        return base;
      }
      base.participationLevel = payload?.participationLevel || base.participationLevel;
      base.capability = base.participationLevel;
      base.validation = raw.map((answer) => validateStoreAnswer(answer, refuseCodes));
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
      base.error = error?.name === 'TimeoutError' ? 'TIMEOUT' : (error?.cause?.code || error?.code || error?.message || 'OFFLINE');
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
