import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { homeServer } from '../server.mjs';
import { disclosedRevision, approvalRevision } from '../04-home/disclosure.mjs';
import { packageApprovalRevision } from '../../store-one-main/20-runtime/system/accept-binding.mjs';
import { openTwin } from '../04-home/twin.mjs';
import { buildWorkPackage } from '../04-home/work-package.mjs';

const origin = 'https://demo.example';
const token = 'c'.repeat(64);

function start(transport) {
  const server = homeServer(origin, token, transport, null, ':memory:', { nodes: [
    { nodeId: 'yard-full', displayName: 'Full', participationLevel: 'FULL_CELL', baseUrl: 'http://yard.example/full' },
    { nodeId: 'yard-quote', displayName: 'Quote', participationLevel: 'QUOTE_ONLY', baseUrl: 'http://yard.example/quote' },
  ] }).listen(0, '127.0.0.1');
  return once(server, 'listening').then(() => server);
}

function post(server, path, body) {
  return fetch('http://127.0.0.1:' + server.address().port + path, {
    method: 'POST',
    headers: { origin, authorization: 'Bearer ' + token, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

test('the disclosed revision matches the store contract and is not the private measurement hash', () => {
  const twin = openTwin(':memory:');
  const pkg = buildWorkPackage(twin.ensure('home-1'), 0);
  twin.close();
  assert.equal(disclosedRevision(pkg), packageApprovalRevision(pkg));
  assert.notEqual(disclosedRevision(pkg), approvalRevision(pkg));
});

test('accept sends the held disclosed revision and rejects a receipt that does not echo it', async (t) => {
  const bodies = [];
  let echo = true;
  const server = await start(async (url, init) => {
    const body = JSON.parse(init.body);
    bodies.push({ url: String(url), body });
    return {
      ok: true, status: 200, json: async () => (echo ? {
        status: 'SUPPORTABLE', priceBasis: 'MODELED', totalUsd: 14.31,
        approvalRevision: body.approvalRevision, previewExpiresAt: body.previewExpiresAt,
        notes: ['accepted=true', 'state=RESERVED'],
      } : {
        status: 'SUPPORTABLE', approvalRevision: 'a'.repeat(64), previewExpiresAt: '1999-01-01T00:00:00.000Z',
      }),
    };
  });
  t.after(() => server.close());
  const preview = await (await post(server, '/v1/home-1/fanout', {
    action: 'preview', packageIds: ['home-1:0'], targetNodeIds: ['yard-full'],
  })).json();
  assert.equal(preview.transmitted, false);
  assert.notEqual(preview.revisions[0].revision, preview.disclosedRevisions[0].revision);
  const accepted = await (await post(server, '/v1/home-1/accept', {
    token: preview.token, nodeId: 'yard-full', packageId: 'home-1:0', revision: preview.revisions[0].revision,
  })).json();
  assert.equal(bodies.length, 1);
  assert.equal(bodies[0].url, 'http://yard.example/full/v1/store-accept');
  assert.equal(bodies[0].body.schema, 'store-accept-v1');
  assert.equal(bodies[0].body.approvalRevision, preview.disclosedRevisions[0].revision);
  assert.equal(bodies[0].body.previewExpiresAt, preview.expiresAt);
  assert.equal(JSON.stringify(bodies[0].body).includes('Fictional Ridge'), false);
  assert.equal(accepted.approvalRevision, preview.disclosedRevisions[0].revision);
  assert.equal(accepted.previewExpiresAt, preview.expiresAt);
  assert.ok(accepted.notes.includes('accepted=true'));
  echo = false;
  const mismatch = await post(server, '/v1/home-1/accept', {
    token: preview.token, nodeId: 'yard-full', packageId: 'home-1:0', revision: preview.revisions[0].revision,
  });
  assert.equal(mismatch.status, 409);
  const refused = await mismatch.json();
  assert.equal(refused.error, 'BINDING_MISMATCH');
  assert.equal(refused.transmitted, true);
  assert.equal(refused.notes, undefined);
});

test('a changed record or an expired preview does not call a yard', async (t) => {
  const bodies = [];
  const server = await start(async (url, init) => {
    bodies.push(JSON.parse(init.body));
    return { ok: true, status: 200, json: async () => ({}) };
  });
  t.after(() => server.close());
  const preview = await (await post(server, '/v1/home-1/fanout', {
    action: 'preview', packageIds: ['home-1:0'], targetNodeIds: ['yard-full'],
  })).json();
  const moved = await (await post(server, '/v1/home-1/twin/room', {
    room: { id: 'room-living', name: 'Living room', lengthIn: 200, widthIn: 168, heightIn: 96 },
  })).json();
  assert.equal(moved.rooms.find((row) => row.id === 'room-living').lengthIn, 200);
  const stale = await (await post(server, '/v1/home-1/accept', {
    token: preview.token, nodeId: 'yard-full', packageId: 'home-1:0', revision: preview.revisions[0].revision,
  })).json();
  assert.equal(stale.error, 'REVISION_STALE');
  assert.equal(stale.transmitted, false);
  assert.equal(bodies.length, 0);
  const fresh = await (await post(server, '/v1/home-1/fanout', {
    action: 'preview', packageIds: ['home-1:0'], targetNodeIds: ['yard-full'],
  })).json();
  const realNow = Date.now;
  Date.now = () => realNow() + 16 * 60 * 1000;
  try {
    const expired = await (await post(server, '/v1/home-1/accept', {
      token: fresh.token, nodeId: 'yard-full', packageId: 'home-1:0', revision: fresh.revisions[0].revision,
    })).json();
    assert.equal(expired.error, 'EXPIRED');
    assert.equal(expired.transmitted, false);
  } finally {
    Date.now = realNow;
  }
  assert.equal(bodies.length, 0);
  const unknown = await post(server, '/v1/home-1/accept', {
    token: fresh.token, nodeId: 'yard-missing', packageId: 'home-1:0', revision: fresh.revisions[0].revision,
  });
  assert.equal(unknown.status, 409);
  assert.equal((await unknown.json()).error, 'TARGET_YARD');
  assert.equal(bodies.length, 0);
});
