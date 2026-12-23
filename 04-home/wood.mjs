// Local owner-operated D1 client. Only the selected revision crosses the process boundary.
import { alcove, reference } from './alcove.mjs';
import { blank, check, details, choices } from './model.mjs';
import { createHash, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, renameSync, mkdirSync, rmdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { isDeepStrictEqual as same } from 'node:util';

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const now = () => new Date().toISOString();
function requireThat(ok, message) { if (!ok) throw Error(message); }
const [command, folder, ...args] = process.argv.slice(2);
const dir = resolve(folder || '.');
const path = name => join(dir, name);
const load = name => JSON.parse(readFileSync(path(name), 'utf8'));
function save(name, value) {
  writeFileSync(path(name), JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
}

function braces(jobId, revision, lengthIn) {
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

function validate(input, answer) {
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

function run() {
  const create = ['start','alcove'].includes(command);
  const home = create ? blank() : check(load('home.json'));
  const events = home.activity;
  const basis = events.filter(e => e.stage === 1).length;
  const revision = 'r' + basis;
  const last = events.at(-1);
  function record(stage, value, note, n = basis) {
    const ref = hash(value);
    const file = ref + '.json';
    try { save(file, value); } catch (error) {
      if (error.code !== 'EEXIST' || !same(load(file), value)) throw error;
    }
    events.push({ at: now(), project: 0, stage, note, ref, basis: n });
    const tmp = randomUUID() + '.tmp';
    save(tmp, check(home));
    renameSync(path(tmp), path('home.json'));
  }
  function read(stage) {
    const event = events.find(e => e.basis === basis && e.stage === stage);
    requireThat(event && /^[a-f0-9]{64}$/.test(event.ref), 'Missing record for this revision');
    const value = load(event.ref + '.json');
    requireThat(hash(value) === event.ref, 'Record digest mismatch');
    return value;
  }
  if (create || ['length','top','species'].includes(command)) {
    const isAlcove = ['alcove','top','species'].includes(command);
    const flag = isAlcove ? '--confirm-alcove' : '--confirm-braces';
    requireThat(args.length === 2 && args[1] === flag, 'Confirm the complete project specification');
    requireThat(create || basis > 0, 'Existing D1 definition required');
    const next = 'r' + (basis + 1);
    if (create) {
      const type = isAlcove ? 'Critical fit' : 'Start your own';
      const name = isAlcove ? 'Alcove' : 'Braces';
      home.projects.push({ type, name, active: true, at: now(),
        notes: Object.fromEntries([...details, ...(choices[type] || [])].map(k => [k, ''])) });
    }
    const prior = basis ? read(1) : null;
    const prev = prior?.definition;
    const jobId = prev?.manifest.jobId ?? randomUUID();
    let definition, note;
    if (isAlcove) {
      const group = prev?.demand.cutPackages?.[0];
      const oldTop = group?.parts[0].spots.at(-1).xIn;
      const oldSpecies = group?.material.species ?? 'pine';
      if (prev) requireThat(group && same(prev, alcove(jobId, revision, oldTop, oldSpecies)), 'Prior alcove differs');
      const top = command === 'species' ? oldTop : Number(args[0]);
      const species = command === 'species' ? args[0] : oldSpecies;
      definition = alcove(jobId, next, top, species);
      note = next + ' · illustrative alcove · ' + species + ' · top elevation ' + top + ' in from base';
    } else {
      const length = Number(args[0]);
      if (prev) requireThat(prev.demand.parts &&
        same(prev, braces(jobId, revision, prev.demand.parts[0].lengthIn)), 'Prior braces differ');
      definition = braces(jobId, next, length);
      note = next + ' · two ' + length + ' in SPF 2×4 braces, 30° parallel face miters, centered spots';
    }
    const input = { schema: 'user-1/wood/v1', definition, provenance: {
      ...(isAlcove ? { sourceReference: reference, datum: 'FROM_BASE', rule: 'DERIVED_FROM_SHELF_ELEVATION' } : {}),
      source: 'User-1', status: 'Confirmed', date: now(), confidence: 'Owner declaration, not field measured',
      covers: ['measurements','operations','material','datum'], definitionHash: hash(definition),
      previousRequestHash: prior ? hash(prior) : null } };
    record(1, input, note, basis + 1);
    console.log(note);
    return;
  }
  requireThat(args[0] === revision && last?.basis === basis, 'Stale revision');
  const input = read(1);
  if (command === 'ask') {
    requireThat(last.stage === 1 && args.length === 2, 'Submit only a new confirmed revision');
    const result = spawnSync(process.execPath, [resolve(args[1])],
      { input: JSON.stringify(input), encoding: 'utf8', timeout: 30000, maxBuffer: 8_000_000 });
    requireThat(result.status === 0, 'Store failed. No answer recorded. ' + (result.stderr || result.error));
    const answer = JSON.parse(result.stdout);
    validate(input, answer);
    const note = 'SIMULATED · MODELED · ' + revision + ' · ' + answer.status + ' · ' +
      (answer.budget ? answer.budget.totalCents + ' cents' : [answer.code, answer.explanation, answer.remedy].join(' · '));
    record(2, answer, note);
    console.log(note);
    if (answer.allocations) {
      for (const row of answer.allocations) console.log('MODELED', row.kind, row.answer.lines[0]);
      console.log('MODELED', answer.budget, answer.manufacturing.seconds, 'modeled seconds', answer.limitations);
    } else if (answer.budget) console.log('MODELED', answer.material.lines[0].sku, answer.manufacturing.seconds, 'modeled seconds', answer.limitations);
    if (answer.status === 'PARTIAL_OFFER') {
      console.log(answer.code, answer.explanation, answer.remedy);
      for (const row of answer.unfinished) console.log(row.partId, row.feature.featureId, row.responsible, row.task);
    }
    return;
  }
  const answer = read(2);
  validate(input, answer);
  const partial = answer.status === 'PARTIAL_OFFER';
  const validDecision = action => action === 'decline' ||
    (action === 'accept-budget' && answer.status === 'SUPPORTABLE') ||
    (action === 'acknowledge' && !partial && answer.status !== 'SUPPORTABLE') ||
    (action === 'agree-both-spots-customer-work' && partial);
  if (command === 'decide') {
    const action = args[1];
    requireThat(last.stage === 2 && args.length === 2 && validDecision(action), 'Decision blocked');
    const decision = { revision, action, answerHash: hash(answer), requestHash: hash(input), at: now(), owner: 'User-1',
      agreedCustomerWork: action === 'agree-both-spots-customer-work' ? answer.unfinished : [] };
    record(3, decision, revision + ' · ' + action + ' · MODELED only. No order.');
    console.log('MODELED', revision, action, 'recorded. No order.');
    return;
  }
  requireThat(command === 'export' && args.length === 1 && last.stage === 3, 'Decision required before export');
  const decision = read(3);
  requireThat(validDecision(decision.action) &&
    same(decision.agreedCustomerWork, decision.action === 'agree-both-spots-customer-work' ? answer.unfinished : []) &&
    decision.revision === revision && decision.answerHash === hash(answer) &&
    decision.requestHash === hash(input), 'Stale decision');
  const { definition, provenance } = input;
  const d = definition.demand;
  const packet = { schema: 'user-1/work-package/v1', priceBasis: 'MODELED', simulated: true,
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
  save(revision + '.packet.json', packet);
  console.log(revision + '.packet.json', 'MODELED', decision.action);
}

try {
  requireThat(folder, 'A dedicated D1 record directory is required');
  if (['start','alcove'].includes(command)) mkdirSync(dir, { mode: 0o700 });
  mkdirSync(path('.lock'));
  try { run(); } finally { rmdirSync(path('.lock')); }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
