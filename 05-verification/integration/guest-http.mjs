// Guest play against a disposable modeled yard. Prices come from that process.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { homeServer } from "../../server.mjs";
import { hash } from "../../04-home/wood-contract.mjs";
import { actionsFor, consequenceHtml, helperHtml } from "../../04-home/guest-view.mjs";

const artifact = process.argv[2] || "/tmp/wood-artifact";
const { windowServer } = await import(pathToFileURL(join(artifact, "20-runtime/system/window-http.mjs")));
const origin = "https://home.example";
const route = "/v1/home-1/wood-budget";
const token = randomBytes(32).toString("hex");
const windowToken = randomBytes(32).toString("hex");
const stable = value => JSON.parse(JSON.stringify(value, (key, item) => key === "evaluatedAt" ? undefined : item));
let yard, privateURL;
const home = homeServer(origin, windowToken, async (url, init) => {
  assert.equal(url, "http://store-one.railway.internal:8080" + route);
  assert.equal(init.headers.Authorization, "Bearer " + token);
  return fetch(privateURL + route, init);
}, token);
async function listen(server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return "http://127.0.0.1:" + server.address().port;
}
async function close(server) {
  if (!server?.listening) return;
  const done = once(server, "close");
  server.close();
  server.closeAllConnections?.();
  await done;
}
async function start(service) {
  await close(yard);
  yard = windowServer(undefined, windowToken, { token, service });
  privateURL = await listen(yard);
}
const replay = (script, input) => JSON.parse(execFileSync(process.execPath, [join(artifact, "20-runtime/system", script)], {
  input: JSON.stringify(input), maxBuffer: 1048576,
}));
let publicURL;
const play = async body => {
  const response = await fetch(publicURL + "/guest/play", {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const payload = await response.json();
  return { status: response.status, payload };
};
const decide = async (payload, action) => fetch(publicURL + "/guest/decide", {
  method: "POST", headers: { Origin: origin, "Content-Type": "application/json" },
  body: JSON.stringify({ input: payload.input, answer: payload.answer, action }),
});
try {
  publicURL = await listen(home);
  await start("select");
  const short = await play({ kind: "braces", lengthIn: 16 });
  const long = await play({ kind: "braces", lengthIn: 18 });
  for (const [got, script] of [[short, "wood-select.mjs"], [long, "wood-select.mjs"]]) {
    assert.equal(got.status, 200);
    const local = replay(script, got.payload.input);
    assert.deepEqual(stable(got.payload.answer), stable(local));
    assert.equal(got.payload.answer.requestHash, hash(got.payload.input));
    assert.equal(got.payload.answer.priceBasis, "MODELED");
    assert.equal(got.payload.answer.simulated, true);
  }
  assert.equal(short.payload.answer.budget.totalCents, 1085);
  assert.equal(long.payload.answer.budget.totalCents, 1087);
  assert.notEqual(short.payload.answer.budget.totalCents, long.payload.answer.budget.totalCents);
  const low = await play({ kind: "alcove", topIn: 65, species: "pine" });
  const high = await play({ kind: "alcove", topIn: 66, species: "pine" });
  assert.deepEqual(stable(low.payload.answer), stable(replay("wood-select.mjs", low.payload.input)));
  assert.deepEqual(stable(high.payload.answer), stable(replay("wood-select.mjs", high.payload.input)));
  assert.equal(low.payload.answer.budget.totalCents, 41192);
  assert.deepEqual(high.payload.answer.budget, low.payload.answer.budget);
  const cherry = await play({ kind: "alcove", topIn: 66, species: "cherry" });
  assert.equal(cherry.payload.answer.status, "REFUSED");
  assert.equal(cherry.payload.answer.budget, undefined);
  assert.ok(cherry.payload.answer.manufacturing.reasonCodes.includes("NOT_OFFERED"));
  const refused = consequenceHtml(cherry.payload) + helperHtml(cherry.payload);
  assert.match(refused, new RegExp(cherry.payload.answer.code));
  assert.match(refused, /Interpreted/);
  assert.equal(refused.includes(String(low.payload.answer.budget.totalCents)), false);
  assert.deepEqual(actionsFor(cherry.payload.answer), ["acknowledge", "decline"]);
  await close(yard);
  yard = null;
  const stopped = await play({ kind: "braces", lengthIn: 16 });
  assert.equal(stopped.status, 502);
  assert.equal(stopped.payload.status, "UNRESOLVED");
  assert.equal(stopped.payload.answer, undefined);
  assert.equal(stopped.payload.budget, undefined);
  await start("cut-only");
  const partial = await play({ kind: "braces", lengthIn: 16 });
  assert.equal(partial.payload.answer.status, "PARTIAL_OFFER");
  assert.equal(partial.payload.answer.budget.totalCents, 1006);
  assert.deepEqual(stable(partial.payload.answer), stable(replay("wood-cut-only.mjs", partial.payload.input)));
  assert.deepEqual(actionsFor(partial.payload.answer), ["agree-both-spots-customer-work", "decline"]);
  assert.equal((await decide(partial.payload, "accept-budget")).status, 409);
  const agreed = await decide(partial.payload, "agree-both-spots-customer-work");
  assert.equal(agreed.status, 200);
  const packet = await agreed.json();
  assert.equal(packet.decision.action, "agree-both-spots-customer-work");
  assert.deepEqual(packet.decision.agreedCustomerWork, partial.payload.answer.unfinished);
  assert.equal(packet.packet.schema, "user-1/work-package/v1");
  console.log("PASS guest braces", short.payload.answer.budget.totalCents, long.payload.answer.budget.totalCents);
  console.log("PASS guest alcove", low.payload.answer.budget.totalCents, high.payload.answer.budget.totalCents);
  console.log("PASS guest cherry", cherry.payload.answer.code, cherry.payload.answer.manufacturing.reasonCodes);
  console.log("PASS guest outage", stopped.status, stopped.payload.status);
  console.log("PASS guest partial", partial.payload.answer.budget.totalCents, partial.payload.answer.code);
} finally {
  await close(home);
  await close(yard);
}
