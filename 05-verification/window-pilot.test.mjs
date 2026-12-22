import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { verifyFixture, match, openings, compatible } from "../04-home/window-pilot.mjs";

const bytes = await readFile(new URL("../04-home/window-pilot.json", import.meta.url));
const cases = await verifyFixture(bytes);
const ids = ["W-003", "W-007", "W-014"];

test("14 distinct openings and unresolved same-basis discrepancy", () => {
  assert.equal(new Set(openings.map(o => o.id)).size, 14);
  assert.deepEqual(openings.filter(o => o.amendedNominal && o.amendedNominal !== o.nominal)
    .map(o => o.id), ["W-014"]);
});

test("only an exact selection and revision can display its own answer", () => {
  for (const [revision, total] of [["r1", 2310], ["mixed", 2215], ["r2", 1490]]) {
    const chosen = revision === "r2" ? ids.slice(0, 2) : ids;
    const s = match(cases, chosen, revision);
    assert.equal(s.storeId, "store-one-specialty-provia-sandbox");
    assert.equal(s.answer.totalUsd, total);
    assert.deepEqual(s.answer.units, s.job.units);
    assert.equal(s.answer.lines.some(l => l.serviceId === "FIELD_MEASURE"), revision !== "r2");
  }
  assert.equal(match(cases, ids.slice(0, 2), "r1"), null);
  assert.equal(match(cases, ids, "r2"), null);
  assert.equal(match(cases, ["W-003", "W-007", "W-007"], "r1"), null);
  const stale = structuredClone(cases);
  stale[0].answer.revisionId = "old";
  assert.equal(match(stale, ids, "r1"), null);
});

test("do not offer an insert budget for a different method or material", () => {
  assert.equal(compatible({"Insert or full frame":"Full-frame tear-out"}), false);
  assert.equal(compatible({"Frame material":"Wood-clad"}), false);
  assert.equal(compatible({"Frame material":"Vinyl"}), true);
});

test("changed snapshot is rejected before rendering", async () => {
  await assert.rejects(verifyFixture(Buffer.concat([bytes, Buffer.from(" ")])), /changed/);
});
