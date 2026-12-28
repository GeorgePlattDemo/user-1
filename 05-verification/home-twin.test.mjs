import { test } from "node:test";
import assert from "node:assert/strict";
import { canConfirm, summarizeIntake } from "../04-home/intake-live.mjs";

const ids = ["home-1:0"];
const yards = ["yard-full"];
const preview = {
  token: "example", transmitted: false,
  expiresAt: new Date(Date.now() + 60000).toISOString(),
  targetNodeIds: yards, packageIds: ids,
  revisions: [{ packageId: ids[0], revision: "example" }],
  disclosedRevisions: [{ packageId: ids[0], revision: "wire" }],
  yards: [{ nodeId: yards[0] }],
  wire: { schema: "authorized-work-v2", packages: [
    { schema: "work-package-v2", packageId: ids[0], revisionId: "r1", definition: { operations: ["crosscut"] } },
  ] },
};

test("confirmation is bound to the preview, recipients, selection and expiry", () => {
  assert.equal(canConfirm(preview, ids, yards), true);
  for (const change of [
    { token: null }, { transmitted: true }, { expiresAt: new Date(0).toISOString() },
    { missing: ["other"] }, { unresolved: [{ code: "MISSING_REQUIRED_FACT" }] },
    { revisions: [] }, { wire: { schema: "authorized-work-v2", packages: [] } },
    { error: "REVISION_STALE" }, { targetNodeIds: [...yards, "yard-cut"] },
  ]) assert.equal(canConfirm({ ...preview, ...change }, ids, yards), false);
  assert.equal(canConfirm(preview, [], yards), false);
  assert.equal(canConfirm(preview, ids, []), false);
});

test("unresolved owner facts and supplier refusals retain their respective reasons", () => {
  assert.match(summarizeIntake({ data: { unresolved: [
    { packageId: ids[0], code: "MISSING_REQUIRED_FACT", fact: "width" },
  ] } }), /Owner review · home-1:0 · MISSING_REQUIRED_FACT · width/);
  const summary = summarizeIntake({ data: { nodes: [
    { nodeId: "cut", answers: [{ status: "REFUSED", refuseCode: "NOT_OFFERED", refuseMessage: "Excluded service" }] },
    { nodeId: "full", answers: [{ status: "SUPPORTABLE", totalUsd: 14.31 }] },
  ] } });
  assert.match(summary, /cut: REFUSED · NOT_OFFERED · Excluded service/);
  assert.match(summary, /full: SUPPORTABLE · \$14.31/);
});

test("a server preview with unresolved measurements stays blocked even with a token", async () => {
  const { buildPreview } = await import("../04-home/disclosure.mjs");
  const incomplete = buildPreview({ packages: [{
    packageId: ids[0], schema: "work-package-v2", revisionId: "r1",
    kind: "window", definition: { geometry: {} }, measurements: [],
  }] }, ids, {});
  assert.ok(incomplete.unresolved.some(item => item.fact === "opening"));
  assert.equal(canConfirm({ ...preview, ...incomplete }, ids, yards), false);
});
