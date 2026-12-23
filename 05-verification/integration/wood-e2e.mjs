// Explicit cross-repo run. The actual Store entry and independent engine are mandatory.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, rmSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { check } from '../../04-home/model.mjs';

const store = resolve(process.argv[2] || '../store-one');
const load = f => JSON.parse(readFileSync(f, 'utf8'));
const digest = o => createHash('sha256').update(JSON.stringify(o)).digest('hex');
const cli = fileURLToPath(new URL('../../04-home/wood.mjs', import.meta.url));
const { estimate } = await import(pathToFileURL(join(store, '14-manufacturing-core/estimate.mjs')));
const { default: Adapter } = await import(pathToFileURL(join(store, '20-runtime/adapters/store-one-adapter.mjs')));
const dir = mkdtempSync(join(tmpdir(), 'wood-e2e-'));
const home = join(dir, 'record');
const run = (cmd, ...args) => execFileSync(process.execPath, [cli, cmd, home, ...args]);
function blocked(cmd, ...args) {
  const before = readFileSync(join(home, 'home.json'));
  const result = spawnSync(process.execPath, [cli, cmd, home, ...args]);
  assert.equal(result.status, 1);
  assert.deepEqual(readFileSync(join(home, 'home.json')), before);
}

try {
  let previous;
  for (const [i, length] of [16, 18].entries()) {
    const rev = 'r' + (i + 1);
    run(i ? 'length' : 'start', String(length), '--confirm-braces');
    blocked('decide', rev, 'accept-budget');
    blocked('ask', rev, join(dir, 'absent-store'));
    if (i) blocked('export', 'r1');
    run('ask', rev, join(store, '20-runtime/system/wood.mjs'));
    blocked('export', rev);
    blocked('decide', 'r0', 'accept-budget');
    assert(!existsSync(join(home, rev + '.packet.json')));
    run('decide', rev, 'accept-budget');
    blocked('decide', rev, 'accept-budget');
    const sidecar = join(home, check(load(join(home, 'home.json'))).activity.at(-2).ref + '.json');
    const bytes = readFileSync(sidecar);
    // Interrupt access to a real receipt, then restore the exact file.
    renameSync(sidecar, sidecar + '.held');
    try { blocked('export', rev); }
    finally { renameSync(sidecar + '.held', sidecar); }
    assert.deepEqual(readFileSync(sidecar), bytes);
    assert(!existsSync(join(home, rev + '.packet.json')));
    run('export', rev);
    const packet = load(join(home, rev + '.packet.json'));
    const { input, answer, decision } = packet;
    const { definition, provenance } = input;
    const history = check(load(join(home, 'home.json'))).activity;
    assert.equal(history.length, 3 * (i + 1));
    for (const [index, value] of [input, answer, decision].entries()) {
      const event = history[i * 3 + index];
      assert.equal(event.stage, index + 1);
      assert.equal(event.basis, i + 1);
      assert.equal(event.ref, digest(value));
      assert.deepEqual(load(join(home, event.ref + '.json')), value);
    }
    assert.equal(provenance.definitionHash, digest(definition));
    assert.equal(provenance.status, 'Confirmed');
    assert.equal(provenance.previousRequestHash, previous ? digest(previous) : null);
    assert.equal(decision.answerHash, digest(answer));
    assert.equal(decision.action, 'accept-budget');
    assert.equal(decision.revision, rev);
    assert.equal(answer.requestHash, digest(input));
    assert.equal(answer.revision, rev);
    assert.equal(answer.physicalRelease, false);
    assert.equal(packet.priceBasis, 'MODELED');
    assert.deepEqual(packet.measurements.provenance, provenance);
    assert.deepEqual(packet.laborScope.requested, ['MITER_LIMITED','SPOT_ON_LOCATION']);
    assert.equal(packet.configuration.datum, 'long-long-outer-edge');
    assert(packet.exclusions.includes('Through drilling') && packet.unresolved.includes('Physical admission'));
    const d = definition.demand;
    assert.equal(d.parts.length, 2);
    assert.equal(d.sawAngleDeg, 30);
    assert.equal(d.cutPlane, 'miter-face');
    assert.equal(d.endRelation, 'parallel');
    for (const part of d.parts) {
      assert.equal(part.lengthIn, length);
      assert.equal(part.features.length, 1);
      assert.equal(part.features[0].xIn, length / 2);
      assert.equal(part.features[0].acrossWidthRule, 'CENTERED_ON_WIDE_FACE');
    }
    if (previous) {
      const prior = structuredClone(previous.definition);
      prior.requestId = definition.requestId;
      prior.manifest.revision = prior.demand.configurationVersion = rev;
      for (const part of prior.demand.parts) {
        part.lengthIn = length;
        part.features[0].xIn = length / 2;
      }
      assert.deepEqual(definition, prior);
    }
    // Recompute independently from the unmodified request and the two declared sources.
    const { answer: plan, audit } = estimate(definition);
    const line = answer.material.lines[0];
    const rack = new Adapter();
    const direct = await rack.evaluate({
      jobId: d.configurationId, revisionId: rev, sku: line.sku, qty: plan.selectedStock[0].qty,
      lengthIn: d.definedWorkpieceLengthIn, operations: d.requiredOps,
    });
    assert.equal(direct.status, 'SUPPORTABLE');
    assert.deepEqual({ ...direct, evaluatedAt: answer.material.evaluatedAt }, answer.material);
    const offer = rack.catalog.items.find(item => item.sku === line.sku);
    assert.equal(offer.lengthIn, plan.selectedStock[0].stockL_in);
    assert.equal(plan.selectedStock[0].qty, 1);
    assert.equal(line.qty, 1);
    assert.equal(answer.budget.materialCents, Math.round(offer.unitPriceUsd * 100));
    assert.equal(answer.budget.machineCents, audit.hourlyCents);
    assert.equal(answer.budget.totalCents, answer.budget.materialCents + audit.hourlyCents);
    assert.deepEqual(answer.manufacturing.operations, plan.operations);
    assert.equal(plan.operations.filter(o => o.category === 'SPOT' && o.coverage).length, 2);
    assert.equal(answer.manufacturing.seconds, plan.time.totalSeconds);
    const noSource = structuredClone(input);
    delete noSource.provenance.confidence;
    const hold = JSON.parse(execFileSync(process.execPath, [join(store, '20-runtime/system/wood.mjs')],
      { input: JSON.stringify(noSource) }));
    assert.equal(hold.status, 'UNRESOLVED');
    assert.equal(hold.code, 'PROVENANCE_INCOMPLETE');
    assert(!hold.budget);
    const replay = JSON.parse(execFileSync(process.execPath, [join(store, '20-runtime/system/wood.mjs')],
      { input: JSON.stringify(input) }));
    for (const a of [answer, replay]) {
      delete a.evaluatedAt;
      delete a.material.evaluatedAt;
    }
    assert.deepEqual(answer, replay);
    console.log('PASS MODELED', rev, length + 'in', offer.sku, line.qty + ' parent',
      answer.budget, plan.time.totalSeconds, 's', decision.action, 'packet verified');
    previous = input;
  }
  console.log('PASS missing Store, missing answer/decision, stale basis, duplicate decision, exact length-only revision');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
