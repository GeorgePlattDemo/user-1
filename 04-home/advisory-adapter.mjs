// Provider-neutral seam. No credentials, network transport, record access or tools.
import { createHash } from 'node:crypto';

const purposes = new Set(['clarify-requirements', 'explain-refusal', 'review-evidence']);
const shape = (value, keys) => value !== null && typeof value === 'object' &&
  !Array.isArray(value) && Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key));
const text = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
const reference = value => text(value, 128);

// Preview exactly these bytes. The caller selects excerpts; no home record is fetched.
export function prepareAdvisory(request) {
  if (!shape(request, ['providerId', 'projectId', 'revision', 'purpose', 'question', 'evidence']) ||
      ![request.providerId, request.projectId, request.revision].every(reference) ||
      !purposes.has(request.purpose) || !text(request.question, 2000) ||
      !Array.isArray(request.evidence) || request.evidence.length > 12 ||
      !Array.from(request.evidence).every(item => shape(item, ['ref', 'excerpt']) &&
        reference(item.ref) && text(item.excerpt, 2000)) ||
      new Set(request.evidence.map(item => item.ref)).size !== request.evidence.length)
    throw Error('INVALID_ADVISORY_REQUEST');
  const { providerId, projectId, revision, purpose, question, evidence } = request;
  const payload = { schema: 'stb-advisory-v1', providerId, projectId, revision, purpose, question,
    evidence: evidence.map(({ ref, excerpt }) => ({ ref, excerpt })) };
  const bytes = JSON.stringify(payload);
  return { bytes, digest: createHash('sha256').update(bytes).digest('hex') };
}

const refused = error => ({ mode: 'advisory', error, proposals: [] });

// Only a trusted host may supply this context. HTTP clients never provide it.
// isCurrent must check actual owner consent, identity and project revision;
// the digest binds that consent to the exact request, not simply to a project.
export async function runAdvisory(request, context) {
  if (typeof context?.adapter !== 'function') return refused('ADAPTER_DISABLED');
  let preview;
  try { preview = prepareAdvisory(request); }
  catch { return refused('INVALID_ADVISORY_REQUEST'); }
  const { approval, isCurrent, adapter } = context;
  const payload = JSON.parse(preview.bytes);
  const { providerId, projectId, revision } = payload;
  const refs = new Set(payload.evidence.map(item => item.ref));
  const approved = () => {
    try {
      return approval?.digest === preview.digest && approval.providerId === providerId &&
        Number.isFinite(approval.expiresAt) && Date.now() < approval.expiresAt &&
        typeof isCurrent === 'function' && isCurrent(preview.digest, projectId, revision) === true;
    } catch { return false; }
  };
  if (!approved()) return refused('ADVISORY_CONSENT_REQUIRED');

  const controller = new AbortController();
  let timer;
  try {
    const limit = new Promise((_, reject) => {
      timer = setTimeout(() => { controller.abort(); reject(Error('timeout')); }, 3000);
    });
    const response = await Promise.race([Promise.resolve().then(() =>
      adapter(payload, { signal: controller.signal })), limit]);
    if (!approved()) return refused('ADVISORY_CONSENT_STALE');
    if (!shape(response, ['proposals']) || !Array.isArray(response.proposals) ||
        response.proposals.length > 5 || !Array.from(response.proposals).every(item =>
          shape(item, ['kind', 'text', 'evidenceRefs']) &&
          ['question', 'explanation'].includes(item.kind) && text(item.text, 1500) &&
          Array.isArray(item.evidenceRefs) && item.evidenceRefs.length <= refs.size &&
          new Set(item.evidenceRefs).size === item.evidenceRefs.length &&
          Array.from(item.evidenceRefs).every(ref => refs.has(ref))))
      return refused('INVALID_ADVISORY_RESPONSE');
    return { mode: 'advisory', status: 'Interpreted', digest: preview.digest,
      proposals: response.proposals.map(({ kind, text, evidenceRefs }) => ({ kind, text, evidenceRefs: [...evidenceRefs] })) };
  } catch { return refused('ADAPTER_UNAVAILABLE'); }
  finally { clearTimeout(timer); }
}
