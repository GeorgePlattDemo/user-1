import test from 'node:test';
import assert from 'node:assert/strict';
import { startCluster } from '../../start-cluster.mjs';
import { validateStoreAnswer } from '../../04-home/yard-client.mjs';
import { requestFor } from '../../04-home/window-request.mjs';

function cents(usd) { return Math.round(usd * 100); }
function answer(comparison, nodeId, packageId) {
  const node = comparison.nodes.find((row) => row.nodeId === nodeId);
  assert.ok(node, nodeId);
  assert.equal(node.ok, true, node.error || nodeId);
  const found = node.answers.find((row) => row.jobId === packageId);
  assert.ok(found, nodeId + ' ' + packageId);
  assert.equal(validateStoreAnswer(found).ok, true, JSON.stringify(validateStoreAnswer(found).errors));
  return found;
}

test('twin export fans out, refuses, and exhausts service capacity', async (t) => {
  const cluster = await startCluster({ ephemeral: true, preview: false });
  t.after(() => cluster.close());
  const headers = {
    origin: cluster.origin,
    authorization: 'Bearer ' + cluster.token,
    'content-type': 'application/json',
  };
  const base = cluster.userBase;
  const loaded = await (await fetch(base + '/v1/home-1/twin', { headers })).json();
  assert.equal(loaded.schema, 'home-digital-twin-v1');
  assert.equal(loaded.rooms.length, 2);
  const room = await (await fetch(base + '/v1/home-1/twin/room', {
    method: 'POST', headers, body: JSON.stringify({ room: { id: 'room-hall', name: 'Hall', lengthIn: 120, widthIn: 48, heightIn: 96 } }),
  })).json();
  assert.ok(room.rooms.some((row) => row.id === 'room-hall' && row.lengthIn === 120));
  const exported = await (await fetch(base + '/v1/home-1/twin/export', { headers })).json();
  assert.equal(exported.packages.length, 6);
  assert.equal(exported.specSummary.schema, 'home-spec-summary-v1');

  const woodBody = Buffer.byteLength(JSON.stringify(exported)) <= 32768
    ? exported
    : { schema: 'whole-of-home-v1', packages: exported.packages, focus: 'wood-brace' };
  const wood = await fetch(base + '/v1/home-1/wood-budget', {
    method: 'POST', headers, body: JSON.stringify(woodBody),
  });
  assert.equal(wood.status, 409);
  assert.deepEqual(await wood.json(), { error: 'CONFIRMED_SUBMISSION_REQUIRED', transmitted: false });

  const windowEnvelope = await fetch(base + '/v1/home-1/window-budget', {
    method: 'POST', headers, body: JSON.stringify({ schema: 'whole-of-home-v1', packages: exported.packages }),
  });
  assert.equal(windowEnvelope.status, 409);
  assert.deepEqual(await windowEnvelope.json(), { error: 'CONFIRMED_SUBMISSION_REQUIRED', transmitted: false });
  const windowJob = requestFor(['W-001'], [], 1, true, null);
  const window = await fetch(base + '/v1/home-1/window-budget', {
    method: 'POST', headers, body: JSON.stringify(windowJob),
  });
  assert.equal(window.status, 200);
  const windowReceipt = await window.json();
  assert.equal(windowReceipt.storeId, 'store-one-specialty-provia-sandbox');
  assert.equal(windowReceipt.answer.status, 'SUPPORTABLE');

  async function preview(packageIds, targetNodeIds) {
    const data = await (await fetch(base + '/v1/home-1/fanout', {
      method: 'POST', headers, body: JSON.stringify({ action: 'preview', packageIds, targetNodeIds }),
    })).json();
    assert.equal(data.transmitted, false);
    assert.equal(JSON.stringify(data.wire).includes('Fictional Ridge'), false);
    assert.equal(JSON.stringify(data.wire).includes('NC-FICTION'), false);
    return data;
  }
  async function confirm(shown, extra = {}) {
    return (await fetch(base + '/v1/home-1/fanout', {
      method: 'POST', headers,
      body: JSON.stringify({
        action: 'confirm', token: shown.token, packageIds: shown.packageIds,
        revisions: shown.revisions, targetNodeIds: shown.targetNodeIds, ...extra,
      }),
    })).json();
  }
  async function accept(nodeId, packageId, shown) {
    return (await fetch(base + '/v1/home-1/accept', {
      method: 'POST', headers,
      body: JSON.stringify({
        token: shown.token, nodeId, packageId,
        revision: shown.revisions.find((row) => row.packageId === packageId).revision,
      }),
    })).json();
  }

  const allYards = ['yard-full', 'yard-cut', 'yard-quote', 'yard-service'];
  const compared = await preview(['home-1:0', 'home-1:1', 'home-1:2', 'home-1:3', 'home-1:5'], allYards);
  const comparison = await confirm(compared);
  assert.equal(comparison.contractVersion, 'whole-home-comparison-v1');
  assert.equal(comparison.nodes.length, 4);
  const braceFull = answer(comparison, 'yard-full', 'home-1:0');
  const braceCut = answer(comparison, 'yard-cut', 'home-1:0');
  const braceQuote = answer(comparison, 'yard-quote', 'home-1:0');
  const braceService = answer(comparison, 'yard-service', 'home-1:0');
  assert.equal(braceFull.status, 'SUPPORTABLE');
  assert.equal(cents(braceFull.totalUsd), 1431);
  assert.equal(braceCut.refuseCode, 'OPERATION_NOT_REGISTERED');
  assert.equal(cents(braceQuote.totalUsd), 1431);
  assert.ok(braceQuote.notes.includes('code=ADMIN_HOLD'));
  assert.equal(braceService.refuseCode, 'SERVICE_UNSUPPORTED');
  const alcove = answer(comparison, 'yard-full', 'home-1:1');
  assert.equal(alcove.refuseCode, 'OPERATION_NOT_REGISTERED');
  assert.ok(alcove.notes.includes('routing=reference-cell'));
  const deck = answer(comparison, 'yard-cut', 'home-1:2');
  assert.equal(deck.refuseCode, 'MATERIAL_NOT_IN_CATALOG');
  assert.equal(deck.lines, undefined);
  const assembly = answer(comparison, 'yard-service', 'home-1:5');
  assert.equal(assembly.status, 'SUPPORTABLE');
  assert.equal(assembly.totalUsd, 85);
  const windowNode = answer(comparison, 'yard-service', 'home-1:3');
  assert.equal(windowNode.status, 'SUPPORTABLE');
  assert.ok(windowNode.notes.some((note) => note.includes('provia-sandbox')));

  const two = await preview(['home-1:0'], ['yard-full', 'yard-cut']);
  const twoAnswers = await confirm(two);
  assert.equal(twoAnswers.transmitted, true);
  assert.deepEqual(twoAnswers.nodes.map((row) => row.nodeId).sort(), ['yard-cut', 'yard-full']);
  const leftOut = await accept('yard-quote', 'home-1:0', two);
  assert.equal(leftOut.error, 'TARGET_YARD');
  assert.equal(leftOut.transmitted, false);

  const bracePreview = await preview(['home-1:0'], ['yard-quote']);
  const blockedAccept = await accept('yard-quote', 'home-1:0', bracePreview);
  assert.equal(blockedAccept.refuseCode, 'ADMIN_HOLD');
  assert.equal(blockedAccept.approvalRevision, bracePreview.disclosedRevisions[0].revision);
  assert.equal(blockedAccept.previewExpiresAt, bracePreview.expiresAt);
  assert.notEqual(blockedAccept.approvalRevision, bracePreview.revisions[0].revision);

  const servicePreview = await preview(['home-1:5'], ['yard-service']);
  for (let i = 0; i < 4; i++) {
    const accepted = await accept('yard-service', 'home-1:5', servicePreview);
    assert.equal(accepted.status, 'SUPPORTABLE', JSON.stringify(accepted));
    assert.ok(accepted.notes.some((note) => note.startsWith('accepted=true')));
    assert.equal(accepted.approvalRevision, servicePreview.disclosedRevisions[0].revision);
    assert.equal(accepted.previewExpiresAt, servicePreview.expiresAt);
  }
  const exhausted = await (await fetch(cluster.nodes[3].baseUrl + '/v1/store-answer', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify(exported.packages[5]),
  })).json();
  assert.equal(exhausted.answers[0].refuseCode, 'STOCK_UNAVAILABLE');
  const fifth = await accept('yard-service', 'home-1:5', servicePreview);
  assert.equal(fifth.refuseCode, 'STOCK_UNAVAILABLE');

  const cut = await (await fetch(cluster.nodes[1].baseUrl + '/v1/store-answer', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      schema: 'work-package-v1', packageId: 'cut-1', kind: 'outdoor',
      definition: { species: 'pine', requestedSpecies: 'pine', geometry: { lengthIn: 96, widthIn: 3.5, thicknessIn: 0.75 }, operations: ['CROSSCUT'], services: [] },
    }),
  })).json();
  assert.equal(cut.answers[0].status, 'SUPPORTABLE');
  assert.equal(cut.answers[0].lines[0].sku, 'S1-PINE-1X4-96-001');

  process.env.SYSTEM_ROOT = cluster.dir;
  const selectedPreview = await preview(['home-1:1'], ['yard-full']);
  const selected = await confirm(selectedPreview, { selectProfile: true });
  delete process.env.SYSTEM_ROOT;
  const alcoveSelect = answer(selected, 'yard-full', 'home-1:1');
  assert.notEqual(alcoveSelect.refuseCode, 'OPERATION_NOT_REGISTERED');
  assert.ok(alcoveSelect.notes.includes('routing=select-profile'));
  assert.equal(alcoveSelect.status, 'SUPPORTABLE');

  const guestHeaders = { origin: cluster.origin, 'content-type': 'application/json' };
  const play = async (body) => (await fetch(base + '/guest/play', {
    method: 'POST', headers: guestHeaders, body: JSON.stringify(body),
  })).json();
  const pine65 = await play({ kind: 'alcove', topIn: 65, species: 'pine' });
  const pine66 = await play({ kind: 'alcove', topIn: 66, species: 'pine' });
  assert.equal(pine65.answer.status, 'SUPPORTABLE');
  assert.equal(pine66.answer.status, 'SUPPORTABLE');
  assert.equal(pine65.answer.budget.totalCents, 41192);
  assert.equal(pine66.answer.budget.totalCents, 41192);
  const guestCherry = await play({ kind: 'alcove', topIn: 66, species: 'cherry' });
  assert.equal(guestCherry.answer.status, 'REFUSED');
  assert.equal(guestCherry.answer.budget, undefined);
  const guestBrace = await play({ kind: 'braces', lengthIn: 16 });
  assert.equal(guestBrace.answer.budget.totalCents, 1085);

  const helper = await (await fetch(base + '/v1/home-1/helper', {
    method: 'POST', headers, body: JSON.stringify({ message: 'load the greensboro home record' }),
  })).json();
  assert.equal(helper.mode, 'fallback');
  assert.equal(helper.tool, 'get_home_record');
  assert.match(helper.baseline.digest, /^[a-f0-9]{64}$/);
  assert.ok(helper.baseline.files.some((file) => file.rel.endsWith('SKILL.md')));
  assert.ok(helper.baseline.files.some((file) => file.rel.includes('06-wood-species-applications.md')));
  assert.ok(helper.result.rooms.some((row) => row.id === 'room-hall'));
  const again = await (await fetch(base + '/v1/home-1/twin', { headers })).json();
  assert.equal(again.rooms.find((row) => row.id === 'room-hall').widthIn, 48);
  const exportedByHelper = await (await fetch(base + '/v1/home-1/helper', {
    method: 'POST', headers, body: JSON.stringify({ tool: 'export_work_package', args: {} }),
  })).json();
  assert.equal(exportedByHelper.result.packages.length, 6);
  assert.equal(exportedByHelper.result.packages[1].definition.species, 'pine');
});
