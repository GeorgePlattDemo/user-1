// Shared by the owner CLI and the same-origin server. No home data or filesystem access.
import { createHash } from 'node:crypto';
import { isDeepStrictEqual as same } from 'node:util';
import { alcove, reference } from './alcove.mjs';

export const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
function requireThat(ok, message) { if (!ok) throw Error(message); }

export function braces(jobId, revision, lengthIn) {
  requireThat(Number.isFinite(lengthIn) && lengthIn > 0, 'Explicit positive length in inches required');
  const parts = [1, 2].map(n => ({
    partId: 'PART-' + n, lengthIn,
    features: [{ featureId: 'SPOT-' + n, kind: 'SPOT_ON_LOCATION', xIn: lengthIn / 2,
      locationRule: 'CENTERED_ON_PART', acrossWidthRule: 'CENTERED_ON_WIDE_FACE' }],
  }));
  return {
    requestType: 'USER_DEFINED_BOARD_V1', requestId: jobId + '-' + revision,
    demand: { title: 'Braces', configurationId: jobId, configurationVersion: revision,
      classId: 'user_defined_board', materialDemand: { species: 'spf', form: 'board', nominalT: 2, nominalW: 4 },
      definedWorkpieceLengthIn: 60, requiredOps: ['MITER_LIMITED', 'SPOT_ON_LOCATION'],
      sawAngleDeg: 30, cutPlane: 'miter-face', datumCMethod: 'REFERENCE_CUT',
      endRelation: 'parallel', lengthDatum: 'long-long-outer-edge',
      declaredSawCuts: parts.length + 1, declaredSpotCount: parts.length, unresolvedConditions: [], parts },
    manifest: { jobId, revision, boardPartIds: parts.map(p => p.partId), sheetPackageIds: [],
      featureIds: parts.flatMap(p => p.features.map(f => f.featureId)), items: [], unresolvedRequirements: [] },
  };
}

export function validate(input, answer) {
  const { definition: d } = input;
  requireThat(answer.schema === 'store-one/wood-budget/v1' && answer.supplier === 'store-one-reference' &&
    answer.priceBasis === 'MODELED' && answer.simulated === true && answer.physicalRelease === false &&
    answer.requestHash === hash(input) && d.manifest.jobId === answer.jobId &&
    d.manifest.revision === answer.revision && Number.isFinite(Date.parse(answer.evaluatedAt)) &&
    ['catalogHash','stockHash','envelopeHash'].every(k => /^sha256:[a-f0-9]{64}$/.test(answer.pins[k])),
    'Stale or unattributed Store reply');
  const partial = answer.status === 'PARTIAL_OFFER';
  if (partial) {
    const expected = structuredClone(d);
    const remaining = expected.demand.parts.map(part => ({
      partId: part.partId, feature: part.features[0],
    }));
    for (const part of expected.demand.parts) part.features = [];
    expected.demand.declaredSpotCount = 0;
    expected.demand.requiredOps = ['MITER_LIMITED'];
    expected.manifest.featureIds = [];
    requireThat(answer.code === 'PARTIAL_OFFER_REQUIRES_AGREEMENT' && answer.explanation &&
      answer.remedy && same(expected, answer.proposed) &&
      answer.unfinished.every(row => row.responsible === 'Customer' && row.task) &&
      same(remaining, answer.unfinished.map(({ partId, feature }) => ({ partId, feature }))),
      'Partial scope mismatch');
  } else if (answer.status !== 'SUPPORTABLE') {
    requireThat(['REFUSED','UNAVAILABLE','UNRESOLVED'].includes(answer.status) && answer.code &&
      answer.remedy && answer.explanation && !answer.budget, 'Invalid hold');
    return;
  }
  const { material: m, manufacturing: a, budget: q } = answer;
  if (d.requestType === 'CUT_PACKAGE_V1') {
    const parts = d.manifest.boardPartIds.slice().sort();
    const ops = ['CROSSCUT', 'SPOT_ON_LOCATION', 'MILL_LONGITUDINAL_PROFILE'];
    requireThat(!partial && answer.manufacturingEdition?.name === 'SELECT-1' &&
      /^[a-f0-9]{64}$/.test(answer.manufacturingEdition.hash) &&
      same(answer.offeredOps.slice().sort(), ops.sort()) && a.model.measured === false &&
      a.seconds > 0 && a.optimization.searchComplete && a.seconds === a.time.totalSeconds &&
      same(a.coverage.boardPartIds, parts) && same(a.components.map(c => c.partId).sort(), parts) &&
      same(a.parents.flatMap(p => p.partIds).sort(), parts) &&
      new Set(a.parents.map(p => p.parentId)).size === a.parents.length &&
      same(a.coverage.itemLineIds, d.manifest.items.map(x => x.lineId).sort()) &&
      same(a.coverage.featureIds, d.manifest.featureIds.slice().sort()) &&
      same(a.operations.filter(e => e.coverage).map(e => e.featureId).sort(), a.coverage.featureIds) &&
      same(answer.allocations.map(x => x.kind), ['boards','hardware']), 'Incomplete package coverage');
    for (const { kind, studySku, answer: receipt } of answer.allocations) {
      const [line] = receipt.lines;
      const qty = kind === 'boards' ? a.parents.length : d.manifest.items[0].qty;
      const cost = kind === 'boards' ? q.materialCents : q.hardwareCents;
      requireThat(receipt.status === 'SUPPORTABLE' && receipt.jobId === answer.jobId &&
        receipt.revisionId === answer.revision && receipt.priceBasis === 'MODELED' &&
        ['catalogHash','stockHash','envelopeHash'].every(k => receipt[k] === answer.pins[k]) &&
        receipt.lines.length === 1 && line.kind === 'material' && line.qty === qty &&
        (kind !== 'boards' || a.parents.every(p => p.storeSku === studySku)) &&
        line.lineTotalUsd === receipt.totalUsd && cost === Math.round(receipt.totalUsd * 100) &&
        cost === Math.round(line.unitPriceUsd * 100) * qty, 'Unattributed package allocation');
    }
    requireThat(q.machineCents === a.studyOnly.hourlyCents &&
      Object.values(q).every(v => Number.isSafeInteger(v) && v >= 0) &&
      q.totalCents === q.materialCents + q.hardwareCents + q.machineCents, 'Inconsistent Store total');
    return;
  }
  requireThat(m.status === 'SUPPORTABLE' && m.jobId === answer.jobId && m.revisionId === answer.revision &&
    m.priceBasis === 'MODELED' && ['catalogHash','stockHash','envelopeHash'].every(k => m[k] === answer.pins[k]) &&
    m.lines.length === 1 && m.lines[0].qty === 1 && m.lines[0].kind === 'material' &&
    a.model.measured === false && a.seconds > 0 &&
    same(a.coverage.boardPartIds, d.manifest.boardPartIds.slice().sort()) &&
    same(a.coverage.featureIds, partial ? [] : d.manifest.featureIds.slice().sort()) &&
    q.materialCents === Math.round(m.totalUsd * 100) && q.machineCents === a.studyOnly.hourlyCents &&
    q.totalCents === q.materialCents + q.machineCents, 'Incomplete or inconsistent Store evidence');
}


export function confirmed(definition, previousRequestHash, date) {
  const fit = definition.requestType === 'CUT_PACKAGE_V1';
  return { schema: 'user-1/wood/v1', definition, provenance: {
    ...(fit ? { sourceReference: reference, datum: 'FROM_BASE', rule: 'DERIVED_FROM_SHELF_ELEVATION' } : {}),
    source: 'User-1', status: 'Confirmed', date, confidence: 'Owner declaration, not field measured',
    covers: ['measurements','operations','material','datum'], definitionHash: hash(definition),
    previousRequestHash } };
}

// Reconstruct only for comparison. Forward the original bytes if they match.
export function verifySubmission(input) {
  const {definition, provenance} = input;
  const {jobId, revision} = definition.manifest;
  const {date, previousRequestHash} = provenance;
  requireThat(typeof jobId === 'string' &&
    /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(jobId) &&
    typeof revision === 'string' && /^r[1-9][0-9]{0,8}$/.test(revision) &&
    (revision === 'r1' ? previousRequestHash === null :
      typeof previousRequestHash === 'string' && /^[a-f0-9]{64}$/.test(previousRequestHash)) &&
    new Date(date).toISOString() === date, 'Invalid revision metadata');
  const d = definition.demand;
  const group = d.cutPackages?.[0];
  if (definition.requestType === 'CUT_PACKAGE_V1')
    requireThat(Number.isFinite(group.parts[0].spots.at(-1).xIn), 'Invalid top elevation');
  const expected = definition.requestType === 'CUT_PACKAGE_V1'
    ? alcove(jobId, revision, group.parts[0].spots.at(-1).xIn, group.material.species)
    : braces(jobId, revision, d.parts[0].lengthIn);
  requireThat(same(input, confirmed(expected, previousRequestHash, date)), 'Unrecognized wood definition');
}

export function legalDecision(answer, action) {
  const partial = answer.status === 'PARTIAL_OFFER';
  return action === 'decline' ||
    (action === 'accept-budget' && answer.status === 'SUPPORTABLE') ||
    (action === 'acknowledge' && !partial && answer.status !== 'SUPPORTABLE') ||
    (action === 'agree-both-spots-customer-work' && partial);
}

export function workPacket(input, answer, decision) {
  const { definition, provenance } = input;
  const d = definition.demand;
  const partial = answer.status === 'PARTIAL_OFFER';
  return { schema: 'user-1/work-package/v1', priceBasis: 'MODELED', simulated: true,
    physicalRelease: false, input, answer, decision,
    measurements: d.cutPackages ? { provenance, conflicts: [], datum: 'FROM_BASE',
      parts: d.cutPackages.flatMap(g => g.parts) } : { provenance, conflicts: [], minimumParentIn: d.definedWorkpieceLengthIn,
      parts: d.parts.map(p => ({ partId: p.partId, lengthIn: p.lengthIn, spotIn: p.features[0].xIn })) },
    configuration: d.cutPackages ? { material: d.cutPackages[0].material,
      method: 'Economy shelf strips', finish: 'Unresolved', fastening: d.itemLines } : { material: d.materialDemand, datum: d.lengthDatum, method: d.cutPlane,
      finish: 'Unresolved', fastening: 'Unresolved' },
    laborScope: { remainingCustomerWork: answer.unfinished ?? [], requested: d.requiredOps ?? ['CROSSCUT','SPOT_ON_LOCATION','MILL_LONGITUDINAL_PROFILE'], offered: partial ? answer.proposed.demand.requiredOps : answer.budget ? (answer.offeredOps ?? d.requiredOps) : [] },
    exclusions: ['Through drilling','Finishing','Assembly','Delivery','Tax','Physical execution'],
    unresolved: ['Finish','Fastening','Site fit','Physical admission',
      ...(answer.allocations ? answer.limitations : []),
      ...(!answer.budget || partial ? [answer.code, answer.explanation] : [])] };
}
