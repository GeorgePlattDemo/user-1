import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { homeServer } from '../server.mjs';
import { checkedYardIds, yardChoiceText, yardControl, intakePanelHtml, summarizeIntake } from '../04-home/intake-live.mjs';
import { readFileSync } from 'node:fs';
import { interpret } from '../04-home/helper.mjs';

const origin = 'https://demo.example';
const token = 'c'.repeat(64);
const nodes = [
  { nodeId: 'yard-full', displayName: 'Full cell', participationLevel: 'FULL_CELL', baseUrl: 'http://full.example' },
  { nodeId: 'yard-cut', displayName: 'Cut yard', participationLevel: 'STOCK_AND_CUT', baseUrl: 'http://cut.example' },
  { nodeId: 'yard-quote', displayName: 'Quote yard', participationLevel: 'QUOTE_ONLY', baseUrl: 'http://quote.example' },
];

test('the intake checkboxes start clear and send only the checked yards', () => {
  const controls = nodes.map(yardControl);
  assert.deepEqual(controls.map((control) => control.checked), [false, false, false]);
  assert.deepEqual(checkedYardIds(controls), []);
  assert.equal(yardChoiceText('TARGET_YARDS_REQUIRED'), 'Choose at least one yard. Nothing was sent.');
  controls[0].checked = true;
  controls[2].checked = true;
  assert.deepEqual(checkedYardIds(controls), ['yard-full', 'yard-quote']);
  const bare = interpret('quote the stores');
  assert.deepEqual(bare.args, {});
  const named = interpret('quote yard-full');
  assert.deepEqual(named.args.targetNodeIds, ['yard-full']);
});

test('the helper asks which yards and does not call all of them', async (t) => {
  const calls = [];
  const server = homeServer(origin, token, async (url) => {
    calls.push(String(url));
    return { ok: true, status: 200, json: async () => ({ answers: [] }) };
  }, null, ':memory:', { nodes }).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const post = (body) => fetch(base + '/v1/home-1/helper', {
    method: 'POST',
    headers: { origin, authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const yards = await (await fetch(base + '/v1/home-1/yards', {
    headers: { origin, authorization: 'Bearer ' + token },
  })).json();
  assert.deepEqual(yards.yards, [
    { nodeId: 'yard-full', displayName: 'Full cell' },
    { nodeId: 'yard-cut', displayName: 'Cut yard' },
    { nodeId: 'yard-quote', displayName: 'Quote yard' },
  ]);
  assert.equal(JSON.stringify(yards).includes('full.example'), false);
  const asked = await (await post({ message: 'quote the stores' })).json();
  assert.equal(asked.reply, 'Which yards should receive this quote?');
  assert.equal(asked.result.transmitted, false);
  assert.equal(asked.result.error, 'TARGET_YARDS_REQUIRED');
  assert.equal(asked.result.targetNodeIds, undefined);
  assert.equal(calls.length, 0);
  const one = await (await post({ message: 'quote yard-full', tool: 'fanout_store_quotes', args: { targetNodeIds: ['yard-full'], packageIds: ['home-1:0'] } })).json();
  assert.deepEqual(one.result.targetNodeIds, ['yard-full']);
  assert.equal(one.result.transmitted, false);
  assert.equal(calls.length, 0);
});

test('the intake panel is grouped and the raw JSON stays one click away', () => {
  const html = intakePanelHtml();
  for (const step of ['1. Ingestion and record', '2. Validation', '3. Disclosure preview', '4. Confirm or cancel', '5. Yard answers and accept']) {
    assert.match(html, new RegExp(step.replace(/[.]/g, '\\.')));
  }
  assert.match(html, /Show raw JSON/);
  assert.match(html, /id="live-yards"/);
  assert.match(readFileSync(new URL('../04-home/home.css', import.meta.url), 'utf8'), /#guest \[hidden\] \{ display: none !important; \}/);
  const summary = summarizeIntake({
    status: 200,
    data: { transmitted: false, error: 'TARGET_YARDS_REQUIRED', targetNodeIds: [] },
  });
  assert.equal(summary, 'Choose at least one yard. Nothing was sent.');
});

test('a supplier cost explanation stays with its own answer and an outage has no price', () => {
  const data = {nodes: [
    {nodeId:'a',ok:true,answers:[{jobId:'j',status:'SUPPORTABLE',totalUsd:14.21,
      notes:['service cents=350','parent unit USD=4.7']}],offers:[{packageId:'j',terms:{E01:'included'}}]},
    {nodeId:'b',ok:false,error:'OFFLINE',answers:[]}
  ]};
  const summary = summarizeIntake({data});
  assert.match(summary,/a: j · SUPPORTABLE · \$14.21 · services \$3.50 · board \$4.70 · extra tags included/);
  assert.match(summary,/b: No supplier answer · OFFLINE$/);
});
