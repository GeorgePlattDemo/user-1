import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { checkReply, requestFor } from "../04-home/window-request.mjs";

const { scenarios } = JSON.parse(await readFile(new URL("../04-home/window-pilot.json", import.meta.url)));
const [first, , pair] = scenarios;
const ids = first.job.units.map(u => u.openingId);

test("confirmed pilot and field revision retain exact Store allocations and pins", () => {
  assert.deepEqual(requestFor(ids, ids, 1, false), first.job);
  const next = requestFor(ids.slice(0, 2), ids, 2, true, first.answer);
  assert.deepEqual(checkReply(next, pair).answer, pair.answer);
  assert.equal(next.catalogHash, first.answer.catalogHash);
  assert.deepEqual(next.services, ["STANDARD_INSTALL_WINDOW"]);
  assert.throws(() => checkReply(next, first));
  assert.throws(() => checkReply({ ...next, catalogHash: "stale" }, pair));
  assert.equal(checkReply(next, { ...pair, answer: { ...pair.answer, status: "REFUSED" } }).answer, undefined);
});

test("stale, misallocated, misattributed or inconsistent answers have no display authority", () => {
  for (const mutate of [
    r => r.storeId = "unknown", r => r.answer.revisionId = "r0", r => r.answer.totalUsd++,
    r => r.answer.units.reverse(), r => r.answer.lines[1].unitIds.pop(),
    r => r.answer.lines[0].qty++, r => r.answer.lines.at(-1).qty++,
    r => r.answer.lines.pop(), r => r.answer.catalogHash = "invalid", r => r.answer.purpose = "order",
  ]) {
    const r = structuredClone(first);
    mutate(r);
    assert.throws(() => checkReply(first.job, r));
  }
});
