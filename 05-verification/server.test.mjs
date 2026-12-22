import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { homeServer } from "../server.mjs";

test("only the exact fictional request reaches private Store One", async t => {
  const origin = "https://demo.example", key = "a".repeat(64);
  const { scenarios } = JSON.parse(readFileSync(new URL("../04-home/window-pilot.json", import.meta.url)));
  let calls = 0;
  const route = "/v1/home-1/window-budget";
  const server = homeServer(origin, key, async (url, init) => {
    calls++;
    assert.equal(url, "http://store-one.railway.internal:8080" + route);
    assert.equal(init.headers.Authorization, "Bearer " + key);
    const job = JSON.parse(init.body);
    if (job.revisionId === "r3") throw Error("offline");
    return Response.json(scenarios.find(s => s.job.revisionId === job.revisionId) ?? scenarios[0]);
  }).listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  const post = (job, from = origin) => fetch(base + route, {
    method: "POST", headers: { origin: from, "Content-Type": "application/json" }, body: JSON.stringify(job),
  });
  assert.match(await (await fetch(base)).text(), /home-budget/);
  for (const p of ["/server.mjs", "/04-home/window-pilot.json", "/.git/config"]) {
    assert.equal((await fetch(base + p)).status, 404);
  }
  const { job } = scenarios[0];
  for (const change of [{ notes: "private" }, { purpose: "order" }, { qty: 4 }, { units: [] }]) {
    assert.equal((await post({ ...job, ...change })).status, 400);
  }
  assert.equal((await post(job, "https://other.example")).status, 403);
  assert.equal(calls, 0);
  for (const s of [scenarios[0], scenarios[2]]) {
    assert.equal((await (await post(s.job)).json()).answer.totalUsd, s.answer.totalUsd);
  }
  for (const revisionId of ["r3", "r4"]) assert.equal((await post({ ...job, revisionId })).status, 502);
  assert.equal(calls, 4);
});
