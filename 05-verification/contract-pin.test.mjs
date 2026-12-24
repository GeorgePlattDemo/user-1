import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { verifyContractPin } from '../04-home/contract-pin.mjs';

test('the vendored store contract matches its pin', () => {
  const pin = verifyContractPin();
  assert.equal(pin.contractSet, 'store-contracts-1');
  assert.equal(pin.storeCommit, '8b6503d4f58f9f6c3033170b0a8981ad630fc153');
});

test('a changed contract byte fails the pin', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pin-'));
  const source = new URL('../contracts/store-one/', import.meta.url);
  cpSync(source, dir, { recursive: true });
  const file = join(dir, 'store-contracts-1', 'refuse-codes-v1.json');
  writeFileSync(file, readFileSync(file, 'utf8').replace('{', '{ '));
  assert.throws(() => verifyContractPin(pathToFileURL(dir + '/')), /CONTRACT_PIN_MISMATCH/);
});
