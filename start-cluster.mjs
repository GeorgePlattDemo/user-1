// One-command whole-of-home cluster: User-1 plus four live Store One nodes.
// Lives in this repository. The sibling checkout must be named store-one-main.
import { createServer } from 'node:http';
import { request as httpRequest } from 'node:http';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { launch, release } from '../store-one-main/36-api/server.mjs';
import { client } from '../store-one-main/25-network/client.mjs';
import { read } from '../store-one-main/22-data-model/domain.mjs';
import { homeServer } from './server.mjs';

const homeProfile = read('../21-interoperability/store.json');

function profile(spec) {
  return {
    ...homeProfile,
    location: spec.location,
    name: spec.name,
    ...(spec.laborMinutes ? { laborMinutes: spec.laborMinutes } : {}),
  };
}

const specs = [
  { key: 'full', nodeId: 'yard-full', location: 'YARD-FULL', name: 'Independent Lumberyard', level: 'FULL_CELL', port: 3001 },
  { key: 'cut', nodeId: 'yard-cut', location: 'YARD-CUT', name: 'Partner Yard', level: 'STOCK_AND_CUT', port: 3002 },
  { key: 'quote', nodeId: 'yard-quote', location: 'YARD-QUOTE', name: 'Quote-Only Yard', level: 'QUOTE_ONLY', port: 3003 },
  { key: 'service', nodeId: 'yard-service', location: 'YARD-SERVICE', name: 'Specialty Window and Triad Assembly', level: 'SERVICE_PROVIDER', port: 3004, specialty: 'provia-sandbox', laborMinutes: 400 },
];

export async function startCluster(options = {}) {
  const ephemeral = options.ephemeral === true;
  const dir = mkdtempSync(join(tmpdir(), 'stb-cluster-'));
  const nodes = [];
  const apps = [];
  for (const spec of specs) {
    const cfg = profile(spec);
    const port = ephemeral ? 0 : spec.port;
    const app = await launch(cfg, join(dir, spec.nodeId + '.sqlite'), port, { specialty: spec.specialty || null, nodeId: spec.nodeId });
    apps.push(app);
    if (spec.level !== 'FULL_CELL') {
      const manager = client(app.base, cfg.location, app.keys.manager, release);
      await manager('/v1/publication', {
        action: 'publish', key: randomUUID(), version: 1, preview: false,
        changes: { participationLevel: spec.level },
      });
    }
    nodes.push({
      nodeId: spec.nodeId,
      displayName: spec.name,
      participationLevel: spec.level,
      baseUrl: app.base,
      specialty: spec.specialty || null,
      location: cfg.location,
      app,
    });
  }
  const origin = 'https://home.local';
  const token = 'b'.repeat(64);
  const woodToken = 'a'.repeat(64);
  const previousWood = process.env.WOOD_URL;
  const previousWindow = process.env.WINDOW_URL;
  process.env.WOOD_URL = nodes[0].baseUrl;
  process.env.WINDOW_URL = nodes[3].baseUrl;
  const twinFile = join(dir, 'home.sqlite');
  const user = homeServer(origin, token, fetch, woodToken, twinFile, { nodes });
  await new Promise((ok, fail) => user.once('error', fail).listen(ephemeral ? 0 : (options.userPort ?? 3000), '127.0.0.1', ok));
  const userBase = 'http://127.0.0.1:' + user.address().port;
  let proxy = null;
  if (options.preview !== false && !ephemeral) {
    proxy = createServer((req, res) => {
      const targetHost = '127.0.0.1:' + user.address().port;
      const upstream = httpRequest({
        hostname: '127.0.0.1', port: user.address().port, path: req.url, method: req.method,
        headers: { ...req.headers, host: targetHost, origin: 'http://' + targetHost },
      }, (up) => {
        res.writeHead(up.statusCode || 502, up.headers);
        up.pipe(res);
      });
      upstream.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); });
      req.pipe(upstream);
    });
    await new Promise((ok, fail) => proxy.once('error', fail).listen(8080, '0.0.0.0', ok));
  }
  return {
    origin, token, woodToken, userBase, nodes, dir,
    async close() {
      if (previousWood === undefined) delete process.env.WOOD_URL; else process.env.WOOD_URL = previousWood;
      if (previousWindow === undefined) delete process.env.WINDOW_URL; else process.env.WINDOW_URL = previousWindow;
      if (proxy) await new Promise((ok) => proxy.close(ok));
      await new Promise((ok) => user.close(ok));
      for (const app of apps) await app.close();
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const cluster = await startCluster();
  console.log(JSON.stringify({ user: cluster.userBase, preview: 'http://127.0.0.1:8080/', nodes: cluster.nodes.map((n) => ({ nodeId: n.nodeId, baseUrl: n.baseUrl, participationLevel: n.participationLevel })) }, null, 2));
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => { await cluster.close(); process.exit(0); });
}
