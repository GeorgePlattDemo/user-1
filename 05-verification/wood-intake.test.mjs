import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { homeServer } from "../server.mjs";
import { braces, confirmed, hash } from "../04-home/wood-contract.mjs";
import { requestFor } from "../04-home/window-request.mjs";

const origin = "https://demo.example";
const token = "a".repeat(64);
const woodToken = "b".repeat(64);
const jobId = "11111111-1111-4111-8111-111111111111";
const submission = confirmed(braces(jobId, "r1", 48), null, "2026-06-01T15:00:00.000Z");

function windowReceipt(job) {
  const lines = [
    { kind: "specialty", sku: job.sku, billingUnit: "unit", qty: job.qty, unitPriceUsd: 1, lineTotalUsd: job.qty },
    ...job.services.map((id) => ({
      kind: "service", serviceId: id, billingUnit: id === "FIELD_MEASURE" ? "visit" : "opening",
      qty: id === "FIELD_MEASURE" ? 1 : job.qty, unitPriceUsd: 1,
      lineTotalUsd: id === "FIELD_MEASURE" ? 1 : job.qty,
    })),
  ];
  return {
    storeId: "store-one-specialty-provia-sandbox",
    answer: {
      contractVersion: "store-answer-v1", jobId: job.jobId, revisionId: job.revisionId,
      catalogHash: "sha256:" + "a".repeat(64), stockHash: "sha256:" + "b".repeat(64),
      envelopeHash: "sha256:" + "c".repeat(64), priceBasis: "MODELED", status: "SUPPORTABLE",
      purpose: "budget", units: job.units, lines, totalUsd: lines.reduce((sum, line) => sum + line.lineTotalUsd, 0),
    },
  };
}
function refused(input) {
  return {
    schema: "store-one/wood-budget/v1", supplier: "store-one-reference",
    priceBasis: "MODELED", simulated: true, physicalRelease: false,
    requestHash: hash(input), jobId: input.definition.manifest.jobId,
    revision: input.definition.manifest.revision, evaluatedAt: "2026-12-24T16:00:00.000Z",
    pins: {
      catalogHash: "sha256:" + "a".repeat(64),
      stockHash: "sha256:" + "b".repeat(64),
      envelopeHash: "sha256:" + "c".repeat(64),
    },
    status: "REFUSED", code: "STOCK_UNAVAILABLE", remedy: "Choose another length.",
    explanation: "Fixture refusal.",
  };
}

test("wood and window routes refuse an envelope before any supplier call", async (t) => {
  const calls = [];
  const server = homeServer(origin, token, async (url, init) => {
    calls.push({ url, body: init.body });
    const input = JSON.parse(Buffer.from(init.body).toString());
    if (url.endsWith("/wood-budget")) return Response.json(refused(input));
    return Response.json(windowReceipt(input));
  }, woodToken).listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  const post = (path, body, raw) => fetch(base + path, {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: raw ?? JSON.stringify(body),
  });
  const envelopes = [
    { schema: "work-package-v1", kind: "wood-brace", definition: { geometry: { lengthIn: 48 } } },
    { schema: "whole-of-home-v1", packages: [], focus: "wood-brace" },
    { twin: { schema: "home-digital-twin-v1", parcel: { id: "NC-FICTION" } }, packages: [] },
  ];
  for (const body of envelopes) {
    const wood = await post("/v1/home-1/wood-budget", body);
    assert.equal(wood.status, 409);
    assert.deepEqual(await wood.json(), { error: "CONFIRMED_SUBMISSION_REQUIRED", transmitted: false });
    const window = await post("/v1/home-1/window-budget", body);
    assert.equal(window.status, 409);
    assert.deepEqual(await window.json(), { error: "CONFIRMED_SUBMISSION_REQUIRED", transmitted: false });
  }
  assert.equal(calls.length, 0);

  const spaced = JSON.stringify(submission, null, 2);
  assert.equal((await post("/v1/home-1/wood-budget", null, spaced)).status, 400);
  assert.equal(calls.length, 0);

  const answer = refused(submission);
  const wood = await post("/v1/home-1/wood-budget", submission);
  assert.equal(wood.status, 200);
  assert.deepEqual(await wood.json(), answer);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url.endsWith("/v1/home-1/wood-budget"), true);
  assert.equal(Buffer.from(calls[0].body).toString(), JSON.stringify(submission));

  const windowJob = requestFor(["W-001"], [], 1, true, null);
  const window = await post("/v1/home-1/window-budget", windowJob);
  assert.equal(window.status, 200);
  assert.equal(calls.length, 2);
  assert.equal(Buffer.from(calls[1].body).toString(), JSON.stringify(windowJob));
});
