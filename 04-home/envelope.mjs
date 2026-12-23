// Project a home twin export or work package into the wood and window routes.
import { braces, confirmed } from './wood-contract.mjs';
import { alcove } from './alcove.mjs';
import { requestFor } from './window-request.mjs';

export function packagesOf(body) {
  if (!body || typeof body !== 'object') return [];
  if (body.schema === 'work-package-v1') return [body];
  if (Array.isArray(body.packages)) return body.packages.filter((p) => p?.schema === 'work-package-v1');
  return [];
}

export function isEnvelope(body) {
  return body?.schema === 'work-package-v1' || body?.twin?.schema === 'home-digital-twin-v1' || body?.schema === 'whole-of-home-v1';
}

const woodJob = '11111111-1111-4111-8111-111111111111';
const alcoveJob = '4f1c0a2e-7b34-4c1a-8d2e-0a1b2c3d4e5f';
const at = '2026-06-01T15:00:00.000Z';

export function projectWoodSubmission(body, focus = null) {
  const packages = packagesOf(body);
  const wanted = focus || body?.focus || null;
  const alcovePkg = packages.find((p) => p.kind === 'wood-alcove');
  const bracePkg = packages.find((p) => p.kind === 'wood-brace');
  const pick = wanted === 'wood-alcove' ? alcovePkg : wanted === 'wood-brace' ? bracePkg : (bracePkg || alcovePkg);
  if (!pick) return null;
  if (pick.kind === 'wood-alcove') {
    const species = pick.definition?.species === 'cherry' ? 'cherry' : 'pine';
    return confirmed(alcove(alcoveJob, 'r1', 65, species), null, at);
  }
  const length = pick.definition?.geometry?.lengthIn;
  if (!(length > 0)) return null;
  return confirmed(braces(woodJob, 'r1', length), null, at);
}

export function projectWindowJob(body) {
  const pkg = packagesOf(body).find((p) => p.kind === 'window');
  const id = pkg?.definition?.geometry?.openingId;
  if (typeof id !== 'string' || !/^W-0(0[1-9]|1[0-4])$/.test(id)) return null;
  return requestFor([id], [], 1, true, null);
}
