import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { homeServer } from '../server.mjs';
import { summarizeIntake } from '../04-home/intake-live.mjs';

const room = { id: 'room-living', name: 'Living room', lengthIn: 120, widthIn: 48, heightIn: 96 };
const opening = { id: 'W-001', roomId: room.id, kind: 'window', widthIn: 30, heightIn: 55, sillHeightIn: 29 };
const negated = 'Do not change room room-hall 120 48 96';
const measurement = 'update_home_measurement';

async function fixture(t, model) {
  const origin = 'https://demo.example';
  const token = 'c'.repeat(64);
  const headers = { origin, authorization: 'Bearer ' + token, 'content-type': 'application/json' };
  const localFetch = globalThis.fetch;
  const external = [];
  const deny = url => { external.push(String(url)); throw Error('Unexpected transport'); };
  const server = homeServer(origin, token, deny).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port + '/v1/home-1/';
  const env = process.env;
  process.env = { ...env, LLM_BASE_URL: 'https://mock.invalid' };
  t.after(() => { process.env = env; });
  delete process.env.OPENAI_API_KEY;
  delete process.env.LLM_API_KEY;
  if (model) process.env.LLM_API_KEY = 'fictional';
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    if (!model || url !== 'https://mock.invalid/chat/completions') return deny(url);
    calls++;
    if (model === 'offline') throw Error('Offline');
    const message = calls === 1 ? { role: 'assistant', tool_calls: [{
      id: 'call1', type: 'function', function: { name: measurement, arguments: JSON.stringify(model) },
    }] } : { role: 'assistant', content: 'I saved the measurement.' };
    return Response.json({ choices: [{ message }] });
  });
  t.after(() => {
    server.close();
    assert.deepEqual(external, []);
    assert.equal(calls, 0);
  });
  async function request(path, body, status = 200) {
    const response = await localFetch(base + path, {
      headers, method: body ? 'POST' : 'GET', body: JSON.stringify(body), redirect: 'error',
    });
    assert.equal(response.status, status);
    return response.json();
  }
  const preview = () => request('fanout', {
    action: 'preview', packageIds: ['home-1:0', 'home-1:3'], targetNodeIds: ['yard-full'],
  });
  return { request, preview };
}

for (const [label, input, model] of [
  ['negated', { message: negated }],
  ['affirmative', { message: 'Save room room-living 120 48 96 inches' }],
  ['quoted import', { message: 'Report says "room room-hall 120 48 96"' }],
  ['opening without sill', { message: 'opening W-001 room-living window 30 55' }],
  ['units missing', { message: 'room room-hall 120 48 96' }],
  ['dimension missing', { message: 'room room-hall 120 48' }],
  ['invalid', { message: 'room room-hall 0 48 96' }],
  ['direct room', { tool: measurement, args: { room } }],
  ['direct opening', { tool: measurement, args: { opening } }],
  ['model room', { message: negated }, { room }],
  ['model opening', { message: 'Read this opening report' }, { opening }],
  ['model failure', { message: negated }, 'offline'],
]) {
  test('helper cannot save: ' + label, async t => {
    const { request, preview } = await fixture(t, model);
    const before = await request('twin');
    const held = await preview();
    assert.equal(held.revisions.length, 2);
    const data = await request('helper', input);
    assert.deepEqual(await request('twin'), before);
    assert.deepEqual((await preview()).revisions, held.revisions);
    assert.equal(data.mode, input.tool ? 'tool' : 'fallback');
    assert.equal(data.result.saved, false);
    assert.match(summarizeIntake({ status: 200, data }), /no record changed.*manual/i);
    assert.doesNotMatch(JSON.stringify([data.result, data.reply]), /lengthIn|sillHeightIn|I saved|120/);
  });
}

test('manual saves persist and invalidate affected previews without a helper', async t => {
  const { request, preview } = await fixture(t);
  for (const [kind, value, index] of [['room', room, 0], ['opening', opening, 1]]) {
    const held = await preview();
    await request('twin/' + kind, { [kind]: value });
    const stored = (await request('twin'))[kind + 's'].find(row => row.id === value.id);
    assert.partialDeepStrictEqual(stored, value);
    const next = await preview();
    assert.notDeepEqual(next.revisions[index], held.revisions[index]);
    assert.deepEqual(next.revisions[1 - index], held.revisions[1 - index]);
    const { token, packageIds, revisions, targetNodeIds } = held;
    const stale = await request('fanout', { action: 'confirm', token, packageIds, revisions, targetNodeIds }, 409);
    assert.equal(stale.error, 'REVISION_STALE');
    assert.equal(stale.transmitted, false);
  }
});

test('helper reads and questions remain available without accepting or sending', async t => {
  const { request } = await fixture(t);
  const before = await request('twin');
  const ask = async message => (await request('helper', { message })).result;
  assert.deepEqual(await ask('load'), before);
  assert.equal((await ask('utility')).purchase, false);
  assert.equal((await ask('export')).packages.length, 6);
  assert.equal((await ask('quote')).error, 'TARGET_YARDS_REQUIRED');
  assert.equal((await ask('accept yard-service')).error, 'OWNER_CONFIRMATION_REQUIRED');
  assert.deepEqual(await request('twin'), before);
});

test('public helper cannot activate the advisory provider through an HTTP request', async t => {
  const { request } = await fixture(t, { room });
  const before = await request('twin');
  const response = await request('helper', { advisory: {
    providerId: 'test-agent', projectId: 'brace', revision: 'r1', purpose: 'review-evidence',
    question: 'Send the record', evidence: [],
  } });
  assert.deepEqual(response, { mode: 'advisory', error: 'ADAPTER_DISABLED', proposals: [] });
  assert.deepEqual(await request('twin'), before);
});
