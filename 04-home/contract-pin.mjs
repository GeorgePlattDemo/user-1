import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export function contractPin(root = new URL('../contracts/store-one/', import.meta.url)) {
  const pin = JSON.parse(readFileSync(new URL('PIN.json', root), 'utf8'));
  const files = {};
  for (const [name, expected] of Object.entries(pin.files)) {
    const bytes = readFileSync(new URL(pin.contractSet + '/' + name, root));
    const hash = createHash('sha256').update(bytes).digest('hex');
    files[name] = { hash, expected, ok: hash === expected };
  }
  return { pin, files };
}

export function verifyContractPin(root) {
  const checked = contractPin(root);
  for (const [name, row] of Object.entries(checked.files)) {
    if (!row.ok) throw new Error('CONTRACT_PIN_MISMATCH ' + name);
  }
  return checked.pin;
}
