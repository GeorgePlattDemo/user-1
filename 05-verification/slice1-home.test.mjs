import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { openTwin, seedTwin, specSummary } from '../04-home/twin.mjs';
import { buildWorkPackage, validateWorkPackage } from '../04-home/work-package.mjs';
import { homeServer } from '../server.mjs';

const contracts = {
  envelope: JSON.parse(readFileSync(new URL('../../store-one-main/20-runtime/contracts/envelope-v1.json', import.meta.url))),
  codes: JSON.parse(readFileSync(new URL('../../store-one-main/20-runtime/contracts/refuse-codes-v1.json', import.meta.url))).codes,
};

test('seeded whole-of-home packages validate against the cell envelope', () => {
  const twin = seedTwin();
  const kinds = ['wood-brace', 'wood-alcove', 'outdoor', 'window', 'door', 'service-referral'];
  const packages = twin.packages.map((p) => buildWorkPackage(twin, p.projectIndex));
  assert.deepEqual(packages.map((p) => p.kind), kinds);
  const verdicts = Object.fromEntries(packages.map((p) => [p.kind, validateWorkPackage(p, contracts)]));
  assert.equal(verdicts['wood-brace'].ok, true);
  assert.equal(verdicts.outdoor.ok, true);
  assert.equal(verdicts.window.ok, true);
  assert.equal(verdicts.door.ok, true);
  assert.equal(verdicts['service-referral'].ok, true);
  assert.equal(verdicts['wood-alcove'].ok, false);
  assert.ok(verdicts['wood-alcove'].refusals.some((r) => r.code === 'OPERATION_NOT_REGISTERED' && r.fact === 'MILL_LONGITUDINAL_PROFILE'));
  assert.equal(packages[1].definition.species, 'pine');
});

test('validator refuses species substitution, unsupported species, and over-length stock', () => {
  const twin = seedTwin();
  const brace = buildWorkPackage(twin, 0);
  const swapped = structuredClone(brace);
  swapped.definition.requestedSpecies = 'cherry';
  swapped.definition.species = 'pine';
  const clash = validateWorkPackage(swapped, contracts);
  assert.equal(clash.ok, false);
  assert.ok(clash.refusals.some((r) => r.code === 'MATERIAL_NOT_IN_CATALOG'));
  assert.equal(swapped.definition.species, 'pine');
  const walnut = structuredClone(brace);
  walnut.definition.species = 'walnut';
  walnut.definition.requestedSpecies = 'walnut';
  assert.ok(validateWorkPackage(walnut, contracts).refusals.some((r) => r.code === 'SPECIES_NOT_OFFERED'));
  const long = structuredClone(brace);
  long.definition.geometry.lengthIn = 200;
  assert.ok(validateWorkPackage(long, contracts).refusals.some((r) => r.code === 'LENGTH_EXCEEDS_ENVELOPE'));
  const traded = buildWorkPackage(twin, 5);
  traded.definition.species = 'pine';
  assert.ok(validateWorkPackage(traded, contracts).refusals.some((r) => r.code === 'SERVICE_UNSUPPORTED'));
});

test('returning owner keeps room and opening edits across a reopened twin file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'twin-'));
  const file = join(dir, 'home.sqlite');
  try {
    const first = openTwin(file);
    assert.equal(first.load('home-1').seeded, true);
    assert.equal(first.load('home-1').rooms.length, 2);
    first.saveRoom('home-1', { id: 'room-hall', name: 'Hall', lengthIn: 120, widthIn: 48, heightIn: 96 });
    first.saveOpening('home-1', { id: 'W-002', roomId: 'room-hall', kind: 'window', widthIn: 24, heightIn: 36, sillHeightIn: 42 });
    const summary = specSummary(first.load('home-1'), contracts);
    assert.ok(summary.rooms.some((r) => r.id === 'room-hall' && r.lengthIn === 120));
    assert.ok(summary.openings.some((o) => o.id === 'W-002'));
    const exported = first.export('home-1', contracts);
    assert.equal(exported.packages.length, 6);
    assert.equal(exported.specSummary.schema, 'home-spec-summary-v1');
    first.close();
    const second = openTwin(file);
    const loaded = second.load('home-1');
    assert.equal(loaded.rooms.find((r) => r.id === 'room-hall').widthIn, 48);
    assert.equal(loaded.openings.find((o) => o.id === 'W-002').sillHeightIn, 42);
    assert.ok(loaded.record.facts.some((f) => f.ref === 'W-002' && f.key === 'Window openings'));
    second.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('guest promotion adds a new opening and keeps the owner room on collision', () => {
  const twin = openTwin(':memory:');
  twin.saveGuest({
    id: 'guest-alcove',
    play: { kind: 'alcove', species: 'poplar', topIn: 48 },
    rooms: [{ id: 'room-living', name: 'Guest living', lengthIn: 10, widthIn: 10, heightIn: 96 },
      { id: 'room-nook', name: 'Nook', lengthIn: 80, widthIn: 40, heightIn: 96 }],
    openings: [{ id: 'W-014', roomId: 'room-nook', kind: 'window', widthIn: 20, heightIn: 30, sillHeightIn: 18 }],
  });
  const promoted = twin.promoteGuest('guest-alcove', 'home-1');
  assert.equal(promoted.rooms.find((r) => r.id === 'room-living').name, 'Living room');
  assert.ok(promoted.rooms.some((r) => r.id === 'room-nook'));
  assert.ok(promoted.openings.some((o) => o.id === 'W-014'));
  assert.equal(twin.guest('guest-alcove').promoted, true);
  assert.throws(() => twin.promoteGuest('guest-alcove', 'home-1'), /CONSENT_OR_SCOPE_REQUIRED/);
  twin.close();
});

test('HTTP twin export requires the home credential and returns the seeded profile', async (t) => {
  const origin = 'https://demo.example';
  const token = 'c'.repeat(64);
  const server = homeServer(origin, token).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const headers = { origin, authorization: 'Bearer ' + token, 'content-type': 'application/json' };
  assert.equal((await fetch(base + '/v1/home-1/twin')).status, 403);
  const loaded = await (await fetch(base + '/v1/home-1/twin', { headers })).json();
  assert.equal(loaded.schema, 'home-digital-twin-v1');
  assert.equal(loaded.rooms.length, 2);
  const edited = await (await fetch(base + '/v1/home-1/twin/room', {
    method: 'POST', headers, body: JSON.stringify({ room: { id: 'room-porch', name: 'Porch', lengthIn: 144, widthIn: 72, heightIn: 90 } }),
  })).json();
  assert.ok(edited.rooms.some((r) => r.id === 'room-porch'));
  const exported = await (await fetch(base + '/v1/home-1/twin/export', { headers })).json();
  assert.equal(exported.specSummary.rooms.length, edited.rooms.length);
});
