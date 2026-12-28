import test from "node:test";
import assert from "node:assert/strict";
import { appendWoodBuild, blank, check, checkWoodBuild, upgrade } from "../04-home/model.mjs";
const at = "2026-12-28T21:00:00.000Z";
const specimen = (id, length) => ({
  schema:"stb-home-build-v1", tile:"start-own", capturedAt:at, physicalRelease:false,
  revision:{tileId:"start-own", definitionRevisionId:id, facts:{length:{value:length,status:"CONFIRMED"}}},
  definition:{length}, answer:null, services:[]
});
test("owning record appends exact independent versions, without a purchase or supplier disclosure", () => {
  const r = blank(), a=specimen("r1",16), b=specimen("r2",18);
  assert.equal(appendWoodBuild(r,a,null,"Hall brace",at),0);
  b.answer={definitionRevisionId:"r2",status:"REFUSED",reasons:["UNSUPPORTED"]};
  appendWoodBuild(r,b,0,"",at);
  assert.deepEqual(r.activity.map(e=>e.woodBuild),[a,b]);
  assert.deepEqual(r.activity.map(e=>e.basis),[1,2]);
  assert.equal(r.preferences.length,0);
  assert.equal(r.confirmations.length,0);
  assert.deepEqual(upgrade(JSON.parse(JSON.stringify(check(r)))),r);
  assert.equal(r.projects.length,1);
});
test("reject wrong revision, wrong tile, release, foreign data, and mismatched target", () => {
  const r=blank(), a=specimen("r1",16);
  appendWoodBuild(r,a,null,"Hall brace",at);
  for(const b of [{...a,physicalRelease:true},{...a,answer:{definitionRevisionId:"wrong"}},
    {...a,tile:"other"},{...a,privateHome:{address:"fictional"}},{...a,revision:{...a.revision,facts:{}}}])
    assert.throws(()=>checkWoodBuild(b));
  assert.throws(()=>appendWoodBuild(r,{...a,tile:"alcove",revision:{...a.revision,tileId:"alcove"}},0,"",at));
  assert.equal(r.activity.length,1);
});
