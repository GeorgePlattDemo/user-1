// Cross-repository proof. Report the historical comparison independently of coverage.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { check } from '../../04-home/model.mjs';

const root = resolve(process.argv[2] || '../store-one');
const script = join(root, '20-runtime/system/wood-select.mjs');
const cli = fileURLToPath(new URL('../../04-home/wood.mjs', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'select-e2e-'));
const job = join(dir, 'fit');
const run = (cmd, ...args) => execFileSync(process.execPath, [cli, cmd, job, ...args]);
const blocked = (cmd,...args) => assert.equal(spawnSync(process.execPath,[cli,cmd,job,...args]).status,1);
const read = path => JSON.parse(readFileSync(path));
const sha = o => createHash('sha256').update(JSON.stringify(o)).digest('hex');
const { estimate } = await import(pathToFileURL(join(root, '14-manufacturing-core/estimate.mjs')));
const { default: Store } = await import(pathToFileURL(join(root, '20-runtime/adapters/store-one-adapter.mjs')));
const store = new Store({ selectStock: true });
const marks = [];
let previous;
try {
  run('alcove','65','--confirm-alcove');
  for (const rev of ['r1','r2','r3']) {
    const cherry = rev === 'r3';
    if (rev === 'r2') run('top','66','--confirm-alcove');
    if (cherry) run('species','cherry','--confirm-alcove');
    run('ask',rev,script);
    blocked('export',rev);
    if (cherry) blocked('decide',rev,'accept-budget');
    const action = cherry ? 'acknowledge' : 'accept-budget';
    run('decide',rev,action);
    run('export',rev);
    const packet = read(join(job,rev+'.packet.json'));
    const {input,answer,decision,laborScope} = packet;
    const {definition, provenance} = input;
    assert.equal(provenance.previousRequestHash, previous ? sha(previous) : null);
    previous = input;
    assert.equal(provenance.definitionHash,sha(definition));
    assert.equal(decision.answerHash,sha(answer));
    assert.equal(answer.requestHash,sha(input));
    assert.equal(decision.action,action);
    assert.equal(answer.revision,rev);
    assert.equal(packet.physicalRelease,false);
    assert.equal(answer.priceBasis,'MODELED');
    assert.deepEqual(answer.pins,await store.getPins());
    const events = check(read(join(job,'home.json'))).activity.slice(-3);
    assert.deepEqual(events.map(e=>e.ref),[input,answer,decision].map(sha));
    const {answer:plan, audit} = estimate(definition,'SELECT-1');
    const positions = new Map(packet.measurements.parts.flatMap(p=>(p.spots||[]).map(f=>[f.featureId,f.xIn])));
    assert.equal(positions.size,20);
    marks.push(positions);
    if (cherry) {
      assert.equal(answer.status,'REFUSED');
      assert.deepEqual(answer.manufacturing,plan);
      assert(plan.reasonCodes.includes('NOT_OFFERED'));
      assert.equal(plan.Q,null);
      assert(!answer.budget && answer.explanation.includes('cherry') && answer.remedy);
      assert.deepEqual(laborScope.offered,[]);
      console.log('MODELED', rev, 'cherry', answer.status, plan.reasonCodes, 'Q', plan.Q, answer.explanation);
      continue;
    }
    assert.equal(answer.status,'SUPPORTABLE');
    assert.equal(plan.complete,true);
    assert.equal(plan.components.length,14);
    assert.equal(plan.manifestCoverage.featureIds.length,25);
    assert.equal(plan.operations.filter(e=>e.kind==='FEATURE_COVERED_BY_PARENT_EDGE_PREPARATION').length,5);
    assert.equal(plan.operations.filter(e=>e.category==='SPOT' && e.coverage).length,20);
    assert.deepEqual(answer.manufacturing.operations,plan.operations);
    assert.deepEqual(answer.manufacturing.physicalGaps,plan.physicalGaps);
    assert(plan.physicalGaps.length && packet.unresolved.length);
    assert.deepEqual(laborScope.offered.slice().sort(),laborScope.requested.slice().sort());
    const costs = {};
    for (const {kind,studySku,answer:receipt} of answer.allocations) {
      const [line] = receipt.lines;
      const row = store.catalog.items.find(i=>i.sku===line.sku);
      assert.equal(row.offered,true);
      assert.equal(row.materialFamily,kind==='boards'?'pine':'hardware');
      assert.equal(line.qty,plan.selectedStock.find(s=>s.storeSku===studySku).qty);
      assert(line.qty<=store.stockDoc.stock[row.sku].onHand);
      costs[kind] = line.qty * Math.round(row.unitPriceUsd*100);
      assert.equal(costs[kind],Math.round(receipt.totalUsd*100));
      console.log('MODELED',rev,line.sku,line.qty,'x',line.unitPriceUsd,'=',line.lineTotalUsd);
    }
    assert.equal(answer.budget.totalCents,costs.boards+costs.hardware+audit.hourlyCents);
    console.log('PASS MODELED',rev,plan.components.length,'parts',plan.time.totalSeconds,'s',answer.budget,'packet verified');
    if (process.argv.some(arg => ['--historical-price-comparison','--compare-zero'].includes(arg)) && answer.budget.totalCents !== 37627) {
      console.log('DIFFERENT MODELED historical comparison (informational)',rev,'expected 37627 cents, observed',answer.budget.totalCents);
      process.exitCode = 1;
    }
  }
  const delta = [...marks[0]].map(([key,x])=>marks[1].get(key)-x);
  assert.equal(delta.filter(n=>n===1).length,4);
  assert.equal(delta.filter(n=>n===0).length,16);
  assert.deepEqual(marks[1],marks[2]);
  console.log('PASS illustrative geometry: four moved +1 in, sixteen fixed. Cherry acceptance blocked.');
} finally {
  rmSync(dir,{ recursive:true,force:true });
}
