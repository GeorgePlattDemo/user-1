import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { homeServer } from "../server.mjs";
import { actionsFor, consequenceHtml, helperHtml, money } from "../04-home/guest-view.mjs";

const origin = "https://demo.example";
const key = "a".repeat(64);
const wood = "b".repeat(64);

async function up(transport, token = wood) {
  const server = homeServer(origin, key, transport, token).listen(0, "127.0.0.1");
  await once(server, "listening");
  return server;
}

test("guest play rejects a supplied total and does not invent one when the yard is down", async t => {
  let calls = 0;
  const server = await up(async () => { calls++; throw Error("down"); });
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port;
  const post = (play, from = origin) => fetch(base + "/guest/play", {
    method: "POST", headers: { origin: from, "Content-Type": "application/json" }, body: JSON.stringify(play),
  });
  assert.match(await (await fetch(base + "/04-home/guest.html")).text(), /Ask one yard/);
  assert.equal((await post({ kind: "braces", lengthIn: 16, totalCents: 1085 })).status, 400);
  assert.equal(calls, 0);
  assert.equal((await post({ kind: "braces", lengthIn: 16 }, "https://other.example")).status, 403);
  const down = await post({ kind: "braces", lengthIn: 16 });
  assert.equal(down.status, 502);
  const body = await down.json();
  assert.equal(body.status, "UNRESOLVED");
  assert.equal(body.budget, undefined);
  assert.equal(body.answer, undefined);
  assert.equal(body.input.definition.demand.parts[0].lengthIn, 16);
  assert.equal(calls, 1);
  const held = await fetch(base + "/guest/decide", {
    method: "POST", headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify({ input: body.input, answer: { status: "SUPPORTABLE", budget: { totalCents: 1 } }, action: "accept-budget" }),
  });
  assert.equal(held.status, 400);
  const view = consequenceHtml(body) + helperHtml(body);
  assert.equal(view.includes("$"), false);
  assert.match(view, /Unresolved/);
  assert.match(view, /Interpreted/);
  assert.deepEqual(actionsFor(body.answer), []);
  assert.equal(money(1085), "$10.85");
});
