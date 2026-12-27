import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { homeServer } from '../server.mjs';
import { disclosedRevision, approvalRevision } from '../04-home/disclosure.mjs';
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
  const disclosed = '162e73eb61c0e0d95ee6df1085f52d290f4f7045bba75f62f3b61a8ef6c11da2';
  assert.equal(disclosedRevision(pkg), disclosed);
  assert.notEqual(disclosedRevision(pkg), approvalRevision(pkg));
});

test('accept sends the held disclosed revision and rejects a receipt that does not echo it', async (t) => {
  const bodies = [];
  let echo = true;
  let supplier = 'wrong-yard';
  const server = await start(async (url, init) => {
    const body = JSON.parse(init.body);
    if (body.packages) {
      const [pkg] = body.packages;
      const pin = 'sha256:' + 'a'.repeat(64);
      return { ok: true, status: 200, json: async () => ({
        storePort: 'StorePort-v2', contractVersion: 'store-node-reply-v1', revisions: [disclosedRevision(pkg)],
        nodeId: supplier, answers: [{ contractVersion: 'store-answer-v1', jobId: pkg.packageId, revisionId: 'r1',
          evaluatedAt: new Date().toISOString(), catalogHash: pin, stockHash: pin, envelopeHash: pin,
          status: 'SUPPORTABLE', totalUsd: 14.31, lines: [{ sku: 'spf', qty: 1, unitPriceUsd: 14.31, lineTotalUsd: 14.31 }] }],
        offers: [{ schema: 'store-offer-v2', id: 'offer1', packageId: pkg.packageId, nodeId: 'yard-full',
          revisionId: 'r1', location: 'FULL', method: 'pickup', terms: { E01: 'priced' }, publication: 1,
          approvalRevision: disclosedRevision(pkg), totalCents: 1431, physicalRelease: false,
          expiresAt: new Date(Date.now()+60000).toISOString() }],
      }) };
    }
    bodies.push({ url: String(url), body });
    return {
      ok: true, status: 200, json: async () => (echo ? {
        receiptId: 'R', revisionId: 'r1', jobId: body.package.packageId, physicalRelease: false, offer: body.offer,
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
  async function confirm(shown) {
    return (await post(server, '/v1/home-1/fanout', { ...shown, action: 'confirm' })).json();
  }
  const wrong = await confirm(preview);
  assert.equal(wrong.nodes[0].error, 'SUPPLIER_OR_REVISION_MISMATCH');
  assert.deepEqual(wrong.nodes[0].answers, []);
  assert.deepEqual(wrong.nodes[0].offers, []);
  supplier = 'yard-full';
  await confirm(preview);
  const accepted = await (await post(server, '/v1/home-1/accept', {
    offerId: 'offer1', consent: true, token: preview.token, nodeId: 'yard-full', packageId: 'home-1:0', revision: preview.revisions[0].revision,
  })).json();
  assert.equal(bodies.length, 1);
  assert.equal(bodies[0].url, 'http://yard.example/full/v1/store-accept');
  assert.equal(bodies[0].body.schema, 'store-accept-v2');
  assert.equal(bodies[0].body.approvalRevision, preview.disclosedRevisions[0].revision);
  assert.equal(bodies[0].body.previewExpiresAt, preview.expiresAt);
  assert.equal(JSON.stringify(bodies[0].body).includes('Fictional Ridge'), false);
  assert.equal(accepted.approvalRevision, preview.disclosedRevisions[0].revision);
  assert.equal(accepted.previewExpiresAt, preview.expiresAt);
  assert.ok(accepted.notes.includes('accepted=true'));
  echo = false;
  const second = await (await post(server, '/v1/home-1/fanout', {
    action: 'preview', packageIds: ['home-1:0'], targetNodeIds: ['yard-full'],
  })).json();
  await confirm(second);
  const mismatch = await post(server, '/v1/home-1/accept', {
    offerId: 'offer1', consent: true, token: second.token, nodeId: 'yard-full', packageId: 'home-1:0', revision: second.revisions[0].revision,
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
