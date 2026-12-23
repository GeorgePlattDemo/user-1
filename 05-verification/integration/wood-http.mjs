// Real HTTP on both legs. Only the private DNS destination changes for this
// rehearsal. Start the same server factories and exercise the owner CLI.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { once } from 'node:events';
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { homeServer } from '../../server.mjs';
import { hash, validate } from '../../04-home/wood-contract.mjs';

const root = resolve(process.argv[2] || '../store-one');
const { windowServer } = await import(pathToFileURL(join(root,'20-runtime/system/window-http.mjs')));
const cli = fileURLToPath(new URL('../../04-home/wood.mjs', import.meta.url));
const origin = 'https://home.example';
const route = '/v1/home-1/wood-budget';
const secret = () => randomBytes(32).toString('hex');
const token = secret(), windowToken = secret();
const folder = mkdtempSync(join(tmpdir(),'d13-'));
const read = p => JSON.parse(readFileSync(p));
const record = name => join(folder,name,'home.json');
const latest = name => read(join(folder,name,read(record(name)).activity.at(-1).ref+'.json'));
const run = async (name,cmd,...args) => (await promisify(execFile)(process.execPath,
  [cli, cmd, join(folder,name), ...args], {env:{...process.env,PUBLIC_ORIGIN:origin}})).stdout;
async function rejected(name,cmd,...args) {
  const before = readFileSync(record(name));
  const err = await run(name,cmd,...args).then(()=>null,e=>e);
  assert.equal(err?.code,1);
  assert.deepEqual(readFileSync(record(name)),before);
  return err.stderr.trim();
}
async function listen(server) {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  return 'http://127.0.0.1:' + server.address().port;
}
async function close(server) {
  if (!server?.listening) return;
  const done = once(server,'close');
  server.close();
  server.closeAllConnections();
  await done;
}
let yard, privateURL, publicURL;
const receipts = [];
const home = homeServer(origin,windowToken,async (url,init)=>{
  assert.equal(url,'http://store-one.railway.internal:8080'+route);
  assert.equal(init.redirect,'error');
  assert.equal(init.headers.Authorization,'Bearer '+token);
  const response = await fetch(privateURL+route,init);
  if (response.ok) receipts.push({ request: JSON.parse(init.body), answer: await response.clone().json() });
  return response;
},token);
async function startYard(service) {
  yard = windowServer(undefined,windowToken,{token,service});
  privateURL = await listen(yard);
}
const post = (url,input,headers={Origin:origin}) => fetch(url+route,{
  method:'POST',headers:{'Content-Type':'application/json',...headers},
  body:typeof input==='string'?input:JSON.stringify(input),
});
async function prove(name,rev,status,action) {
  const input = latest(name), count = receipts.length;
  await run(name,'ask-http',rev,publicURL);
  assert.equal(receipts.length,count+1);
  const answer = latest(name);
  assert.deepEqual(receipts.at(-1),{request:input,answer});
  assert.equal(answer.status,status);
  // Independent local CLI replay against the same edition. Normalize only
  // evaluation timestamps, and only in temporary comparison copies.
  const script = name === 'cut' ? 'wood-cut-only.mjs' : 'wood-select.mjs';
  const local = JSON.parse(execFileSync(process.execPath,[join(root,'20-runtime/system',script)],
    {input:JSON.stringify(input), maxBuffer:1048576}));
  const stable = obj => JSON.parse(JSON.stringify(obj,(key,value)=>key==='evaluatedAt'?undefined:value));
  assert.deepEqual(stable(answer),stable(local));
  assert.equal(answer.requestHash,hash(input));
  assert.equal(answer.physicalRelease,false);
  assert.equal(answer.simulated,true);
  assert.equal(answer.priceBasis,'MODELED');
  assert(!JSON.stringify(answer).includes(token));
  await rejected(name,'export',rev);
  if (status!=='SUPPORTABLE') await rejected(name,'decide',rev,'accept-budget');
  if (status==='PARTIAL_OFFER') await rejected(name,'decide',rev,'acknowledge');
  assert(!existsSync(join(folder,name,rev+'.packet.json')));
  await run(name,'decide',rev,action);
  await run(name,'export',rev);
  const packet=read(join(folder,name,rev+'.packet.json'));
  assert.deepEqual(packet.input,input);
  assert.deepEqual(packet.answer,answer);
  assert.equal(packet.decision.action,action);
  assert.equal(packet.decision.answerHash,hash(answer));
  assert.equal(packet.decision.requestHash,hash(input));
  assert.equal(packet.decision.revision,rev);
  console.log('PASS HTTP SIMULATED MODELED',name,rev,status,answer.budget?.totalCents??'no price',
    action,'packet verified');
  return packet;
}
try {
  await startYard('select');
  publicURL=await listen(home);
  await run('braces','start','16','--confirm-braces');
  const valid=latest('braces');
  const auth={Authorization:'Bearer '+token,'X-Wood-Request':hash(valid)};
  for (const headers of [{}, {...auth,Origin:origin}, {...auth,Authorization:'Bearer '+windowToken}])
    assert.equal((await post(privateURL,valid,headers)).status,403);
  assert.equal((await post(privateURL,valid,{...auth,'X-Wood-Request':hash({})})).status,400);
  assert.equal((await post(publicURL,valid,{Origin:'https://other.example'})).status,403);
  assert.equal((await post(publicURL,valid,{Origin:origin,'Content-Type':'text/plain'})).status,415);
  assert.equal((await post(publicURL,' '.repeat(32769))).status,413);
  for (const invalid of [{...valid,notes:'private'}, {...valid,cutOnly:true}, {...valid,price:1},
    '{','{"schema":"extra",'+JSON.stringify(valid).slice(1)]) {
    assert.equal((await post(publicURL,invalid)).status,400);
  }
  const stale=structuredClone(valid);
  stale.definition.manifest.revision='r2';
  stale.provenance.definitionHash=hash(stale.definition);
  assert.equal((await post(publicURL,stale)).status,400);
  assert.equal((await post(privateURL,stale,{...auth,'X-Wood-Request':hash(stale)})).status,400);
  assert.equal(receipts.length,0);
  console.log('PASS origin, separate credentials, private route, body limit, malformed and stale requests');
  const first = await prove('braces','r1','SUPPORTABLE','accept-budget');
  await run('braces','length','18','--confirm-braces');
  await rejected('braces','ask-http','r1',publicURL);
  assert.throws(()=>validate(latest('braces'),first.answer),/Stale/);
  const second = await prove('braces','r2','SUPPORTABLE','accept-budget');
  assert.equal(second.input.provenance.previousRequestHash,hash(first.input));
  for (const [packet,length] of [[first,16],[second,18]]) {
    const d=packet.input.definition.demand;
    assert.equal(d.sawAngleDeg,30);
    assert.equal(d.endRelation,'parallel');
    assert.deepEqual(d.parts.map(p=>[p.lengthIn,p.features[0].xIn]),[[length,length/2],[length,length/2]]);
  }
  await run('alcove','alcove','65','--confirm-alcove');
  const low=await prove('alcove','r1','SUPPORTABLE','accept-budget');
  await run('alcove','top','66','--confirm-alcove');
  const high=await prove('alcove','r2','SUPPORTABLE','accept-budget');
  assert.equal(high.input.provenance.previousRequestHash,hash(low.input));
  const marks = p=>new Map(p.measurements.parts.flatMap(part=>(part.spots??[]).map(f=>[f.featureId,f.xIn])));
  const delta=[...marks(low)].map(([id,x])=>marks(high).get(id)-x);
  assert.equal(delta.filter(n=>n===1).length,4);
  assert.equal(delta.filter(n=>n===0).length,16);
  assert.deepEqual(high.answer.budget,low.answer.budget);
  for (const p of [low,high]) {
    assert.equal(p.answer.manufacturing.components.length,14);
    assert(p.answer.manufacturing.physicalGaps.length);
    assert.equal(p.answer.allocations.length,2);
  }
  console.log('PASS illustrative 65 to 66 in: 4 moved, 16 fixed, 14 parts, physical holds preserved');
  await run('alcove','species','cherry','--confirm-alcove');
  const cherry=await prove('alcove','r3','REFUSED','acknowledge');
  assert(!cherry.answer.budget);
  assert(cherry.answer.manufacturing.reasonCodes.includes('NOT_OFFERED'));
  console.log('MODELED NOT_OFFERED',cherry.answer.explanation);
  await close(yard);
  await run('cut','start','16','--confirm-braces');
  const unavailable=await post(publicURL,latest('cut'));
  assert.equal(unavailable.status,502);
  const state=await unavailable.json();
  assert.equal(state.status,'UNRESOLVED');
  assert.equal(state.source,'User-1');
  assert.equal(state.requestHash,hash(latest('cut')));
  assert(!state.answer && !state.budget && !state.supplier);
  const message=await rejected('cut','ask-http','r1',publicURL);
  assert.match(message,/UNRESOLVED/);
  await rejected('cut','decide','r1','accept-budget');
  await rejected('cut','export','r1');
  console.log('PASS Store stopped: HTTP',unavailable.status,message);
  await startYard('cut-only');
  const partial=await prove('cut','r1','PARTIAL_OFFER','agree-both-spots-customer-work');
  assert.deepEqual(partial.decision.agreedCustomerWork,partial.answer.unfinished);
  const ids=partial.laborScope.remainingCustomerWork.map(row=>row.feature.featureId);
  assert.deepEqual(ids,['SPOT-1','SPOT-2']);
  console.log('PASS retry, ordinary acceptance blocked, customer agreement recorded for',ids);
  assert.equal(receipts.length,6);
  console.log('PASS six HTTP receipts equal independent local Store CLI replays except evaluation timestamps');
} finally {
  await close(home);
  await close(yard);
  rmSync(folder,{recursive:true,force:true});
}
