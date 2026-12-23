import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(process.argv[2] || '../store-one');
const store = join(root, '20-runtime/system/wood.mjs');
const restricted = join(root, '20-runtime/system/wood-cut-only.mjs');
const { estimate } = await import(pathToFileURL(join(root, '14-manufacturing-core/estimate.mjs')));
const cli = fileURLToPath(new URL('../../04-home/wood.mjs', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'scope-'));
const run = (cmd, caseName, ...args) => execFileSync(process.execPath, [cli, cmd, join(dir, caseName), ...args]);
const packet = (name, rev) => JSON.parse(readFileSync(join(dir, name, rev + '.packet.json')));
try {
  run('alcove','fit','65','--confirm-alcove');
  const marks = [];
  for (const rev of ['r1','r2','r3']) {
    if (rev === 'r2') run('top','fit','66','--confirm-alcove');
    if (rev === 'r3') run('species','fit','cherry','--confirm-alcove');
    run('ask','fit',rev,store);
    assert.equal(spawnSync(process.execPath,[cli,'decide',join(dir,'fit'),rev,'accept-budget']).status,1);
    run('decide','fit',rev,'acknowledge');
    run('export','fit',rev);
    const { input, answer, decision, measurements } = packet('fit',rev);
    const actual = estimate(input.definition).answer;
    assert.deepEqual(answer.manufacturing, actual);
    assert.equal(actual.status, 'REFUSED');
    assert.equal(actual.Q, null);
    assert.equal(answer.budget, undefined);
    assert.equal(answer.code, 'INVENTORY_INSUFFICIENT');
    assert.equal(decision.action, 'acknowledge');
    const species = rev === 'r3' ? 'cherry' : 'pine';
    assert(answer.explanation.includes(species) && answer.remedy);
    assert.equal(measurements.parts.length,14);
    const positions = new Map();
    for (const p of measurements.parts.filter(p => p.spots)) {
      assert.deepEqual(p.spots.map(f => f.xIn),[12,24,36,45,rev === 'r1' ? 65 : 66]);
      for (const f of p.spots) positions.set(f.featureId, f.xIn);
    }
    assert.equal(positions.size,20);
    marks.push(positions);
    console.log('MODELED', rev, species, actual.status, actual.reasonCodes, 'Q', actual.Q, answer.explanation);
  }
  const delta = [...marks[0]].map(([k,x]) => marks[1].get(k) - x);
  assert.equal(delta.filter(x => x === 1).length,4);
  assert.equal(delta.filter(x => x === 0).length,16);
  assert.deepEqual(marks[1], marks[2]);
  console.log('PASS illustrative geometry: 4 moved +1 in, 16 fixed. No physical measurements.');
  run('start','cut','16','--confirm-braces');
  run('ask','cut','r1',restricted);
  for (const [cmd, ...args] of [['decide','accept-budget'],['decide','acknowledge'],['export']]) {
    assert.equal(spawnSync(process.execPath,[cli,cmd,join(dir,'cut'),'r1',...args]).status,1);
    assert(!existsSync(join(dir,'cut','r1.packet.json')));
  }
  run('decide','cut','r1','agree-both-spots-customer-work');
  run('export','cut','r1');
  const { answer, decision, input, laborScope } = packet('cut','r1');
  assert.equal(answer.status,'PARTIAL_OFFER');
  assert.equal(answer.code,'PARTIAL_OFFER_REQUIRES_AGREEMENT');
  assert.equal(input.definition.manifest.featureIds.length,2);
  assert.deepEqual(decision.agreedCustomerWork,answer.unfinished);
  assert.deepEqual(laborScope.offered,['MITER_LIMITED']);
  assert.deepEqual(laborScope.remainingCustomerWork.map(x=>x.feature.featureId),input.definition.manifest.featureIds);
  const plan = estimate(answer.proposed);
  assert.equal(plan.answer.complete,true);
  assert.equal(plan.answer.operations.filter(x=>x.kind === 'SAW_ON').length,3);
  assert(!plan.answer.operations.some(x=>x.category === 'SPOT'));
  assert.equal(plan.audit.hourlyCents,answer.budget.machineCents);
  console.log('PASS MODELED simulated cut-only',answer.code,answer.budget,'3 saw cycles, 0 spots. Explicit agreement recorded for',
    answer.unfinished.map(x=>x.feature.featureId));
} finally {
  rmSync(dir,{ recursive: true, force: true });
}
