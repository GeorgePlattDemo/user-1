import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { join } from 'node:path';

export function storeRoot() {
  if (!process.env.STORE_ROOT && process.argv[2] && !process.argv[2].startsWith('-')) {
    process.env.STORE_ROOT = process.argv[2];
  }
  if (!process.env.STORE_ROOT) throw new Error('STORE_ROOT is required');
  return process.env.STORE_ROOT;
}

export function storeScript(name) {
  return join(storeRoot(), '20-runtime/system', name);
}

export function replay(op, body) {
  return JSON.parse(execFileSync(process.execPath, [join(storeRoot(), '20-runtime/scripts/replay-check.mjs'), op], {
    input: JSON.stringify(body ?? {}),
    encoding: 'utf8',
    maxBuffer: 1048576,
  }));
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
  });
}

export async function spawnWindow(windowToken, woodToken, service) {
  const port = await freePort();
  const child = spawn(process.execPath, [join(storeRoot(), '20-runtime/system/window-http.mjs')], {
    env: {
      ...process.env,
      PORT: String(port),
      WINDOW_TOKEN: windowToken,
      WOOD_TOKEN: woodToken,
      WOOD_SERVICE: service,
    },
    stdio: 'ignore',
  });
  const base = 'http://127.0.0.1:' + port;
  for (let i = 0; i < 50; i += 1) {
    try {
      const response = await fetch(base + '/healthz');
      if (response.ok) {
        return { base, async close() { child.kill(); } };
      }
    } catch { /* not listening yet */ }
    await new Promise((done) => setTimeout(done, 50));
  }
  child.kill();
  throw new Error('window process did not start');
}
