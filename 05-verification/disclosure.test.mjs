import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { homeServer } from '../server.mjs';
import { openTwin } from '../04-home/twin.mjs';
import { buildWorkPackage } from '../04-home/work-package.mjs';

const origin = 'https://demo.example';
const token = 'c'.repeat(64);

async function start(bodies) {
  const transport = async (url, init) => {
    bodies.push({ url: String(url), body: JSON.parse(init.body) });
    return { ok: true, status: 200, json: async () => ({ answers: [] }) };
  };
  const server = homeServer(origin, token, transport, null, ':memory:', { nodes: [
    { nodeId: 'yard-full', displayName: 'Full', participationLevel: 'FULL_CELL', baseUrl: 'http://127.0.0.1:9' },
    { nodeId: 'yard-quote', displayName: 'Quote', participationLevel: 'QUOTE_ONLY', baseUrl: 'http://127.0.0.1:9' },
  ] }).listen(0, '127.0.0.1');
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

test('unconfirmed fan-out sends nothing, and a confirmed package omits the rest of the home', async (t) => {
  const bodies = [];
  const server = await start(bodies);
  t.after(() => server.close());
  const idle = await (await post(server, '/v1/home-1/fanout', {})).json();
  assert.equal(idle.transmitted, false);
  assert.equal(bodies.length, 0);
  const cancelled = await (await post(server, '/v1/home-1/fanout', { action: 'cancel' })).json();
  assert.equal(cancelled.transmitted, false);
  assert.equal(bodies.length, 0);
  const preview = await (await post(server, '/v1/home-1/fanout', {
    action: 'preview', packageIds: ['home-1:0'], targetNodeIds: ['yard-full', 'yard-quote'],
  })).json();
  assert.equal(preview.transmitted, false);
  assert.equal(bodies.length, 0);
  const wire = JSON.stringify(preview.wire);
  assert.equal(wire.includes('Fictional Ridge'), false);
  assert.equal(wire.includes('NC-FICTION'), false);
  assert.equal(wire.includes('home-1:1'), false);
  assert.equal(wire.includes('utility'), false);
  assert.equal(preview.wire.packages.length, 1);
  assert.equal(preview.wire.packages[0].packageId, 'home-1:0');
  assert.equal(preview.wire.twin, undefined);
  const stale = await (await post(server, '/v1/home-1/fanout', {
    action: 'confirm', token: preview.token, packageIds: preview.packageIds,
    targetNodeIds: preview.targetNodeIds,
    revisions: preview.revisions.map((row) => ({ ...row, revision: '0'.repeat(64) })),
  })).json();
  assert.equal(stale.error, 'REVISION_STALE');
  assert.equal(bodies.length, 0);
  const sent = await (await post(server, '/v1/home-1/fanout', {
    action: 'confirm', token: preview.token, packageIds: preview.packageIds,
    targetNodeIds: preview.targetNodeIds, revisions: preview.revisions,
  })).json();
  assert.equal(sent.transmitted, true);
  assert.equal(bodies.length, 2);
  assert.equal(JSON.stringify(bodies[0].body), JSON.stringify(bodies[1].body));
  assert.equal(JSON.stringify(bodies[0].body).includes('Fictional Ridge'), false);
  assert.equal(bodies[0].body.packages.length, 1);
  assert.equal('combinedTotalUsd' in sent, false);
});

test('a changed measurement invalidates approval and does not cross into another room or window', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'home-'));
  const twin = openTwin(join(dir, 'twin.sqlite'));
  t.after(() => { twin.close(); rmSync(dir, { recursive: true, force: true }); });
  const before = buildWorkPackage(twin.ensure('home-1'), 0);
  twin.saveRoom('home-1', { id: 'room-kitchen', name: 'Kitchen', lengthIn: 150, widthIn: 120, heightIn: 96 });
  const afterKitchen = buildWorkPackage(twin.ensure('home-1'), 0);
  assert.equal(afterKitchen.measurements[0].value, before.measurements[0].value);
  assert.equal(afterKitchen.measurements[0].ref, 'room-living');
  assert.equal(twin.ensure('home-1').rooms.find((row) => row.id === 'room-living').lengthIn, 216);
  twin.saveOpening('home-1', { id: 'W-002', roomId: 'room-living', kind: 'window', widthIn: 24, heightIn: 36, sillHeightIn: 42 });
  const window = buildWorkPackage(twin.ensure('home-1'), 3);
  assert.equal(window.measurements.every((row) => row.ref === 'W-001'), true);
  assert.equal(JSON.stringify(window).includes('W-002'), false);
  const prior = twin.ensure('home-1').record.facts.filter((row) => row.ref === 'W-001' && row.key === 'Window openings');
  twin.saveOpening('home-1', { id: 'W-001', roomId: 'room-living', kind: 'window', widthIn: 34, heightIn: 60, sillHeightIn: 30 });
  const later = twin.ensure('home-1').record.facts.filter((row) => row.ref === 'W-001' && row.key === 'Window openings');
  assert.equal(later.length, prior.length + 1);
  assert.equal(later[0].value, prior[0].value);
  const conflicted = buildWorkPackage(twin.ensure('home-1'), 3);
  assert.equal(conflicted.measurements.find((row) => row.key === 'Window openings').status, 'Conflicting');
  const links = twin.ensure('home-1').links.filter((row) => row.openingId === 'W-001');
  assert.equal(new Set(links.map((row) => row.projectIndex)).size, 2);
  const alcove = buildWorkPackage(twin.ensure('home-1'), 1);
  assert.equal(alcove.definition.geometry.lengthIn, 72);
  assert.equal(alcove.measurements[0].ref, 'alcove-1');
});

test('a utility bill is compared without a purchase, a diagnosis, or a disclosure', async (t) => {
  const bodies = [];
  const server = await start(bodies);
  t.after(() => server.close());
  const first = await (await fetch('http://127.0.0.1:' + server.address().port + '/v1/home-1/utility', {
    headers: { origin, authorization: 'Bearer ' + token },
  })).json();
  assert.equal(first.connected, false);
  assert.equal(first.review.compared, false);
  const second = await (await post(server, '/v1/home-1/utility', {
    bill: { id: 'bill-2026-07', periodStart: '2026-06-15', periodEnd: '2026-07-14', kwh: 980, rateCents: 12, totalCents: 14000 },
  })).json();
  assert.equal(second.review.compared, true);
  assert.ok(second.review.changed.includes('consumption'));
  assert.ok(second.review.changed.includes('billing period'));
  assert.ok(second.review.changed.includes('charge does not equal consumption times rate'));
  assert.equal(second.review.changed.includes('rate'), false);
  assert.equal(second.review.purchase, false);
  assert.equal(second.review.diagnosis, false);
  assert.equal(second.review.disclosure, false);
  assert.equal(bodies.length, 0);
  const kept = await (await post(server, '/v1/home-1/utility/decision', { billId: 'bill-2026-07', choice: 'ask-for-evidence' })).json();
  assert.equal(kept.decisions.at(-1).choice, 'ask-for-evidence');
  assert.equal(kept.decisions.at(-1).purchase, false);
  const helper = await (await post(server, '/v1/home-1/helper', { message: 'the utility bill went up' })).json();
  assert.equal(helper.tool, 'review_utility_bill');
  assert.equal(helper.result.purchase, false);
  const quiet = await (await post(server, '/v1/home-1/helper', { message: 'quote the stores' })).json();
  assert.equal(quiet.result.transmitted, false);
  assert.equal(bodies.length, 0);
});
