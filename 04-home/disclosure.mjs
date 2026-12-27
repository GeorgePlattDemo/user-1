// Owner disclosure. The stored work package stays complete. The wire copy does not.
import { packageSchema, validateWorkPackage } from './work-package.mjs';
import { createHash } from 'node:crypto';

const withheld = [
  'twin',
  'specSummary',
  'Property address',
  'Parcel ID',
  'preferences',
  'utility bills',
  'unselected projects',
];

export function projectForStore(pkg) {
  const geometry = pkg?.definition?.geometry || {};
  const machining = pkg.definition?.machining;
  const fields = pkg.kind === 'wood-brace' ? ['quantity','angle','plane','ends','datum','spotXIn']
    : ['mode','removalIn','pathLengthIn','totalDepthIn'];
  if (machining && Object.keys(machining).some(k => !fields.includes(k))) throw Error('Unknown operation geometry');
  const wire = {
    schema: packageSchema,
    revisionId: pkg.revisionId,
    packageId: pkg.packageId,
    kind: pkg.kind,
    definition: {
      laborScope: pkg.laborScope ?? pkg.definition?.laborScope,
      exclusions: pkg.exclusions ?? pkg.definition?.exclusions,
      grade: pkg.definition?.grade ?? null,
      machining: machining ?? null,
      geometry: {
        lengthIn: geometry.lengthIn ?? null,
        widthIn: geometry.widthIn ?? null,
        thicknessIn: geometry.thicknessIn ?? null,
        openingId: geometry.openingId ?? null,
      },
      species: pkg.definition?.species ?? null,
      requestedSpecies: pkg.definition?.requestedSpecies ?? null,
      operations: [...(pkg.definition?.operations || [])],
      providerId: pkg.definition?.providerId ?? null,
      services: [...(pkg.definition?.services || [])],
    },
  };
  const d = wire.definition;
  if (d.laborScope) {
    const { included, requested } = d.laborScope;
    d.laborScope = { included, requested };
    if (![...included,...requested,...d.exclusions].every(v => typeof v === 'string' && /^[A-Za-z _-]{1,40}$/.test(v)))
      throw Error('Invalid service scope');
  }
  for (const value of [wire.packageId, wire.kind, wire.revisionId, d.grade, d.species, d.requestedSpecies,
    d.providerId, ...d.operations, ...d.services, ...Object.values(d.geometry), ...Object.values(machining || {})])
    if (value != null && !['number','string'].includes(typeof value)) throw Error('Invalid disclosure field');
  return wire;
}

export function approvalRevision(pkg) {
  return createHash('sha256').update(JSON.stringify({
    packageId: pkg.packageId,
    kind: pkg.kind,
    revisionId: pkg.revisionId,
    definition: pkg.definition, laborScope: pkg.laborScope, exclusions: pkg.exclusions, unresolved: pkg.unresolved,
    measurements: pkg.measurements || [],
  })).digest('hex');
}

// Hash exactly the allowlisted wire bytes, including grade, features and revision.
export function disclosedRevision(pkg) {
  return createHash('sha256').update(JSON.stringify(projectForStore(pkg))).digest('hex');
}

export function buildPreview(exported, packageIds, contracts) {
  const wanted = new Set(packageIds || []);
  const selected = (exported?.packages || []).filter((pkg) => wanted.has(pkg.packageId));
  const missing = [...wanted].filter((id) => !selected.some((pkg) => pkg.packageId === id));
  // Registration and offered species belong to each supplier, not the owner's reference profile.
  const unresolved = selected.flatMap(pkg => validateWorkPackage(pkg, contracts).refusals
    .filter(r => !['OPERATION_NOT_REGISTERED','SPECIES_NOT_OFFERED','LENGTH_EXCEEDS_ENVELOPE','WIDTH_EXCEEDS_ENVELOPE'].includes(r.code))
    .map(r => ({ packageId: pkg.packageId, code: r.code, fact: r.fact })));
  const wire = { schema: 'authorized-work-v2', packages: selected.map(projectForStore) };
  const body = JSON.stringify(wire);
  return {
    schema: 'owner-disclosure-v1',
    transmitted: false,
    packageIds: selected.map((pkg) => pkg.packageId),
    missing, unresolved,
    revisions: selected.map((pkg) => ({ packageId: pkg.packageId, revision: approvalRevision(pkg) })),
    disclosedRevisions: selected.map((pkg) => ({ packageId: pkg.packageId, revision: disclosedRevision(pkg) })),
    bytes: Buffer.byteLength(body),
    wire,
    withheld,
  };
}

export function sameRevisions(left, right) {
  const a = [...(left || [])].sort((x, y) => x.packageId.localeCompare(y.packageId));
  const b = [...(right || [])].sort((x, y) => x.packageId.localeCompare(y.packageId));
  return JSON.stringify(a) === JSON.stringify(b);
}

export function reviewBills(bills) {
  const unknown = ['No utility account is connected. These rows are fictional bills the owner entered.'];
  if (!Array.isArray(bills) || bills.length < 2) {
    return {
      compared: false, changed: [], unknown: [...unknown, 'A comparison needs an earlier bill.'],
      proposal: 'Keep this bill. Nothing is disclosed, diagnosed, or purchased.',
      purchase: false, diagnosis: false, disclosure: false,
    };
  }
  const prev = bills[bills.length - 2];
  const next = bills[bills.length - 1];
  const changed = [];
  if (next.kwh !== prev.kwh) changed.push('consumption');
  if (next.rateCents !== prev.rateCents) changed.push('rate');
  if (next.periodStart !== prev.periodStart || next.periodEnd !== prev.periodEnd) changed.push('billing period');
  const expected = next.kwh * next.rateCents;
  if (next.totalCents !== expected) changed.push('charge does not equal consumption times rate');
  if (changed.includes('consumption')) unknown.push('The bill does not say why consumption changed.');
  return {
    compared: true,
    previous: { id: prev.id, periodStart: prev.periodStart, periodEnd: prev.periodEnd, kwh: prev.kwh, rateCents: prev.rateCents, totalCents: prev.totalCents },
    current: { id: next.id, periodStart: next.periodStart, periodEnd: next.periodEnd, kwh: next.kwh, rateCents: next.rateCents, totalCents: next.totalCents },
    expectedChargeCents: expected,
    changed,
    unknown,
    proposal: 'You can ask for the meter-reading detail, dismiss the flag, or wait for more evidence. The helper will not buy, diagnose, or send this bill.',
    purchase: false, diagnosis: false, disclosure: false,
  };
}
