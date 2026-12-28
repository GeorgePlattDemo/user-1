import test from 'node:test';
import assert from 'node:assert/strict';
import { validateStoreAnswer } from '../04-home/yard-client.mjs';

const pin = 'sha256:' + 'a'.repeat(64);
function quote(totalUsd, ...lines) {
  return {
    contractVersion: 'store-answer-v1', jobId: 'example', revisionId: 'r1',
    evaluatedAt: '2026-12-27T12:00:00Z', status: 'SUPPORTABLE',
    catalogHash: pin, stockHash: pin, envelopeHash: pin, priceBasis: 'MODELED', notes: [],
    lines: lines.map(([qty, unitPriceUsd, lineTotalUsd]) =>
      ({ sku: 'EXAMPLE', qty, unitPriceUsd, lineTotalUsd })), totalUsd,
  };
}

test('a $100 line cannot support a $1 quote', () => {
  assert.equal(validateStoreAnswer(quote(100, [1, 100, 100])).ok, true);
  assert.equal(validateStoreAnswer(quote(1, [1, 100, 100])).ok, false);
});

test('check each extension and sum in cents, including fractional quantities', () => {
  for (const answer of [quote(0.3, [1, 0.1, 0.1], [1, 0.2, 0.2]),
    quote(0.29, [0.29, 1, 0.29]), quote(0, [1, 0, 0])])
    assert.equal(validateStoreAnswer(answer).ok, true);
  for (const answer of [quote(1, [2, 1, 1]), quote(1, [1, 1, 0.99], [1, 0, 0.01]),
    quote(1, [1, 0.999, 1]), quote(1, [1, 1, 1.001]), quote(0.29, [1, 0.1, 0.1], [1, 0.2, 0.2]),
    quote(1e15, [1, 1e15, 1e15]), quote(0, [1e308, 1, 0])])
    assert.equal(validateStoreAnswer(answer).ok, false, JSON.stringify(answer));
});
