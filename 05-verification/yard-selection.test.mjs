import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { homeServer } from '../server.mjs';

const origin = 'https://demo.example';
const token = 'c'.repeat(64);
const nodes = [
  { nodeId: 'yard-full', displayName: 'Full cell', participationLevel: 'FULL_CELL', baseUrl: 'http://full.example' },
  { nodeId: 'yard-cut', displayName: 'Cut yard', participationLevel: 'STOCK_AND_CUT', baseUrl: 'http://cut.example' },
  { nodeId: 'yard-quote', displayName: 'Quote yard', participationLevel: 'QUOTE_ONLY', baseUrl: 'http://quote.example' },
  { nodeId: 'yard-service', displayName: 'Service yard', participationLevel: 'SERVICE_PROVIDER', baseUrl: 'http://service.example' },
];

async function start(calls) {
  const server = homeServer(origin, token, async (url) => {
    calls.push(String(url));
    return { ok: true, status: 200, json: async () => ({ answers: [] }) };
  }, null, ':memory:', { nodes }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  return server;
}

function post(server, path, body) {
  return fetch('http://127.0.0.1:' + server.address().port + path, {
    method: 'POST',
    headers: { origin, authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

test('confirm calls only the yards named in the preview', async (t) => {
  const calls = [];
  const server = await start(calls);
  t.after(() => server.close());
  const preview = await (await post(server, '/v1/home-1/fanout', {
    action: 'preview', packageIds: ['home-1:0'], targetNodeIds: ['yard-cut', 'yard-full'],
  })).json();
  assert.equal(preview.transmitted, false);
  assert.equal(calls.length, 0);
  assert.deepEqual(preview.targetNodeIds, ['yard-cut', 'yard-full']);
  assert.deepEqual(preview.yards, [
    { nodeId: 'yard-cut', displayName: 'Cut yard' },
    { nodeId: 'yard-full', displayName: 'Full cell' },
  ]);
  const sent = await (await post(server, '/v1/home-1/fanout', {
    action: 'confirm', token: preview.token, packageIds: preview.packageIds,
    revisions: preview.revisions, targetNodeIds: ['yard-full', 'yard-cut'],
  })).json();
  assert.equal(sent.transmitted, true);
  assert.deepEqual(calls.map((url) => new URL(url).host).sort(), ['cut.example', 'full.example']);
  const changed = await (await post(server, '/v1/home-1/fanout', {
    action: 'confirm', token: preview.token, packageIds: preview.packageIds,
    revisions: preview.revisions, targetNodeIds: ['yard-full', 'yard-quote'],
  })).json();
  assert.equal(changed.error, 'REVISION_STALE');
  assert.equal(changed.transmitted, false);
  assert.equal(calls.length, 2);
  for (const targetNodeIds of [[], null, ['yard-full', 'yard-full'], ['yard-full', 'yard-missing']]) {
    const refused = await (await post(server, '/v1/home-1/fanout', {
      action: 'preview', packageIds: ['home-1:0'], ...(targetNodeIds ? { targetNodeIds } : {}),
    })).json();
    assert.equal(refused.transmitted, false);
    assert.equal(refused.token, null);
    assert.equal(refused.error, 'TARGET_YARDS_REQUIRED');
  }
  const missing = await (await post(server, '/v1/home-1/fanout', {
    action: 'confirm', token: preview.token, packageIds: preview.packageIds, revisions: preview.revisions,
  })).json();
  assert.equal(missing.error, 'TARGET_YARDS_REQUIRED');
  assert.equal(missing.transmitted, false);
  assert.equal(calls.length, 2);
  const other = await (await post(server, '/v1/home-1/fanout?owner=other-home', {
    action: 'confirm', token: preview.token, packageIds: preview.packageIds,
    revisions: preview.revisions, targetNodeIds: preview.targetNodeIds,
  })).json();
  assert.equal(other.error, 'PREVIEW_REQUIRED');
  assert.equal(other.transmitted, false);
  const quote = await (await post(server, '/v1/home-1/accept', {
    token: preview.token, nodeId: 'yard-quote', packageId: 'home-1:0', revision: preview.revisions[0].revision,
  })).json();
  assert.equal(quote.error, 'TARGET_YARD');
  assert.equal(quote.transmitted, false);
  assert.equal(calls.length, 2);
  const realNow = Date.now;
  Date.now = () => realNow() + 16 * 60 * 1000;
  try {
    const expired = await (await post(server, '/v1/home-1/fanout', {
      action: 'confirm', token: preview.token, packageIds: preview.packageIds,
      revisions: preview.revisions, targetNodeIds: preview.targetNodeIds,
    })).json();
    assert.equal(expired.error, 'EXPIRED');
    assert.equal(expired.transmitted, false);
  } finally {
    Date.now = realNow;
  }
  assert.equal(calls.length, 2);
});

test('a new preview drops an expired preview token', async (t) => {
  const calls = [];
  const server = await start(calls);
  t.after(() => server.close());
  const preview = await (await post(server, '/v1/home-1/fanout', {
    action: 'preview', packageIds: ['home-1:0'], targetNodeIds: ['yard-full'],
  })).json();
  const realNow = Date.now;
  let next;
  Date.now = () => realNow() + 16 * 60 * 1000;
  try {
    next = await (await post(server, '/v1/home-1/fanout', {
      action: 'preview', packageIds: ['home-1:0'], targetNodeIds: ['yard-full'],
    })).json();
  } finally {
    Date.now = realNow;
  }
  assert.notEqual(next.token, preview.token);
  const gone = await (await post(server, '/v1/home-1/fanout', {
    action: 'confirm', token: preview.token, packageIds: preview.packageIds,
    revisions: preview.revisions, targetNodeIds: preview.targetNodeIds,
  })).json();
  assert.equal(gone.error, 'PREVIEW_REQUIRED');
  assert.equal(gone.transmitted, false);
  const still = await (await post(server, '/v1/home-1/fanout', {
    action: 'confirm', token: next.token, packageIds: next.packageIds,
    revisions: next.revisions, targetNodeIds: next.targetNodeIds,
  })).json();
  assert.equal(still.transmitted, true);
  assert.equal(calls.length, 1);
});
