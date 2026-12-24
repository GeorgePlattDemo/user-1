// Owner disclosure. The stored work package stays complete. The wire copy does not.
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
  return {
    schema: 'work-package-v1',
    packageId: pkg.packageId,
    kind: pkg.kind,
    definition: {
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
}

export function approvalRevision(pkg) {
  return createHash('sha256').update(JSON.stringify({
    packageId: pkg.packageId,
    kind: pkg.kind,
    definition: pkg.definition,
    measurements: pkg.measurements || [],
  })).digest('hex');
}

// Store One recomputes this from the package it receives. Measurements stay out.
// The key order matches store-one system/accept-binding.mjs packageApprovalRevision.
export function disclosedRevision(pkg) {
  const geometry = pkg?.definition?.geometry || {};
  const canonical = {
    schema: 'work-package-v1',
    packageId: pkg?.packageId ?? null,
    kind: pkg?.kind ?? null,
    definition: {
      geometry: {
        lengthIn: geometry.lengthIn ?? null,
        widthIn: geometry.widthIn ?? null,
        thicknessIn: geometry.thicknessIn ?? null,
        openingId: geometry.openingId ?? null,
      },
      species: pkg?.definition?.species ?? null,
      requestedSpecies: pkg?.definition?.requestedSpecies ?? null,
      operations: Array.isArray(pkg?.definition?.operations) ? [...pkg.definition.operations] : [],
      providerId: pkg?.definition?.providerId ?? null,
      services: Array.isArray(pkg?.definition?.services) ? [...pkg.definition.services] : [],
    },
  };
  return createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
}

export function buildPreview(exported, packageIds) {
  const wanted = new Set(packageIds || []);
  const selected = (exported?.packages || []).filter((pkg) => wanted.has(pkg.packageId));
  const missing = [...wanted].filter((id) => !selected.some((pkg) => pkg.packageId === id));
  const wire = { schema: 'authorized-work-v1', packages: selected.map(projectForStore) };
  const body = JSON.stringify(wire);
  return {
    schema: 'owner-disclosure-v1',
    transmitted: false,
    packageIds: selected.map((pkg) => pkg.packageId),
    missing,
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
