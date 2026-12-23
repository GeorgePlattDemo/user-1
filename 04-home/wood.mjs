// Local owner-operated D1 client. Only the selected revision crosses the process boundary.
import { hash, braces, validate, confirmed, verifySubmission } from './wood-contract.mjs';
import { alcove } from './alcove.mjs';
import { blank, check, details, choices } from './model.mjs';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, renameSync, mkdirSync, rmdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { isDeepStrictEqual as same } from 'node:util';

const now = () => new Date().toISOString();
function requireThat(ok, message) { if (!ok) throw Error(message); }
const [command, folder, ...args] = process.argv.slice(2);
const dir = resolve(folder || '.');
const path = name => join(dir, name);
const load = name => JSON.parse(readFileSync(path(name), 'utf8'));
function save(name, value) {
  writeFileSync(path(name), JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
}

async function run() {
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
    const input = confirmed(definition, prior ? hash(prior) : null, now());
    record(1, input, note, basis + 1);
    console.log(note);
    return;
  }
  requireThat(args[0] === revision && last?.basis === basis, 'Stale revision');
  const input = read(1);
  if (command === 'ask' || command === 'ask-http') {
    requireThat(last.stage === 1 && args.length === 2, 'Submit only a new confirmed revision');
    let answer;
    if (command === 'ask-http') {
      verifySubmission(input);
      const origin = process.env.PUBLIC_ORIGIN;
      const target = args[1];
      requireThat(/^https:\/\/[a-z0-9.-]+$/.test(origin) &&
        (target === origin || /^http:\/\/127\.0\.0\.1:[0-9]{1,5}$/.test(target)),
        'Use the configured User-1 origin or a local verification server');
      try {
        const response = await fetch(target + '/v1/home-1/wood-budget', {
          method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' },
          body: JSON.stringify(input), redirect: 'error', signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) throw Error('HTTP ' + response.status);
        answer = await response.json();
        validate(input, answer);
      } catch {
        throw Error('UNRESOLVED · No verified Store response. No answer recorded. Retry this revision.');
      }
    } else {
      const result = spawnSync(process.execPath, [resolve(args[1])],
        { input: JSON.stringify(input), encoding: 'utf8', timeout: 30000, maxBuffer: 8_000_000 });
      requireThat(result.status === 0, 'Store failed. No answer recorded. ' + (result.stderr || result.error));
      answer = JSON.parse(result.stdout);
      validate(input, answer);
    }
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
  try { await run(); } finally { rmdirSync(path('.lock')); }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
