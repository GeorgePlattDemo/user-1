import { packageSchema } from './work-package.mjs';
import { requestFor } from './window-request.mjs';

export function packagesOf(body) {
  if (!body || typeof body !== 'object') return [];
  if (['work-package-v1', packageSchema].includes(body.schema)) return [body];
  if (Array.isArray(body.packages)) return body.packages.filter((p) => ['work-package-v1', packageSchema].includes(p?.schema));
  return [];
}

export function isEnvelope(body) {
  return ['work-package-v1', packageSchema].includes(body?.schema) || body?.twin?.schema === 'home-digital-twin-v1' || body?.schema === 'whole-of-home-v1';
}

export function projectWindowJob(body) {
  const pkg = packagesOf(body).find((p) => p.kind === 'window');
  const id = pkg?.definition?.geometry?.openingId;
  if (typeof id !== 'string' || !/^W-0(0[1-9]|1[0-4])$/.test(id)) return null;
  return requestFor([id], [], 1, true, null);
}
