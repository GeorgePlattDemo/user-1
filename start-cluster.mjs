// Starts User-1 and, when STORE_ROOT is set, four yard processes.
// This file does not import another repository.
import { createServer } from 'node:http';
import { request as httpRequest } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { randomBytes } from 'node:crypto';
import { homeServer } from './server.mjs';

const specs = [
  { nodeId: 'yard-full', location: 'YARD-FULL', name: 'Independent Lumberyard', level: 'FULL_CELL', woodService: 'select' },
  { nodeId: 'yard-cut', location: 'YARD-CUT', name: 'Partner Yard', level: 'STOCK_AND_CUT' },
  { nodeId: 'yard-quote', location: 'YARD-QUOTE', name: 'Quote-Only Yard', level: 'QUOTE_ONLY' },
  { nodeId: 'yard-service', location: 'YARD-SERVICE', name: 'Specialty Window and Triad Assembly', level: 'SERVICE_PROVIDER', specialty: 'provia-sandbox', laborMinutes: 400 },
];

function storeRoot() {
  const root = process.env.STORE_ROOT;
  if (!root) throw new Error('STORE_ROOT is required to start yard processes');
  return root;
}

function startNode(spec, dir) {
  const root = storeRoot();
  const profile = JSON.parse(readFileSync(join(root, '21-interoperability/store.json'), 'utf8'));
  profile.location = spec.location;
  profile.name = spec.name;
  if (spec.publication || spec.level !== 'FULL_CELL')
    profile.publication = { ...spec.publication, participationLevel: spec.level };
  if (spec.laborMinutes !== undefined) profile.laborMinutes = spec.laborMinutes;
  if (spec.woodService) profile.woodService = spec.woodService;
  const cfg = join(dir, spec.nodeId + '.json');
  writeFileSync(cfg, JSON.stringify(profile));
  const home = join(dir, spec.nodeId);
  mkdirSync(home, { recursive: true });
  const child = spawn(process.execPath, [join(root, '36-api/server.mjs'), cfg], {
    env: {
      ...process.env,
      YARD_JSON: '1',
      YARD_HOME: home,
      PORT: '0',
      YARD_NODE_ID: spec.nodeId,
      ...(spec.specialty ? { YARD_SPECIALTY: spec.specialty } : {}),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let buf = '';
  let stderr = '';
  const reported = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(spec.nodeId + ' did not report: ' + stderr)), 10000);
    child.stdout.on('data', (chunk) => {
      buf += chunk.toString();
      const line = buf.split('\n').find((row) => row.startsWith('{'));
      if (!line) return;
      clearTimeout(timer);
      resolve(JSON.parse(line));
    });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    child.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(spec.nodeId + ' exited ' + code + ' ' + stderr));
    });
  });
  return { child, reported, spec };
}

export async function startCluster(options = {}) {
  const ephemeral = options.ephemeral === true;
  const dir = options.directory ?? (ephemeral ? null : process.env.STB_DATA_DIR) ?? mkdtempSync(join(tmpdir(), 'stb-cluster-'));
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const suppliers = options.suppliers ?? specs;
  if (!suppliers.length || new Set(suppliers.map(s => s.nodeId)).size !== suppliers.length ||
      new Set(suppliers.map(s => s.location)).size !== suppliers.length ||
      suppliers.some(s => !/^[a-z0-9-]+$/.test(s.nodeId))) throw Error('Distinct yard profiles required');
  const started = suppliers.map((spec) => startNode(spec, dir));
  const apps = [];
  for (const row of started) {
    const reported = await row.reported;
    const node = { ...row, ...reported };
    apps.push(node);
  }
  const nodes = apps.map((node) => ({
    nodeId: node.spec.nodeId,
    displayName: node.spec.name,
    participationLevel: node.spec.level,
    baseUrl: node.base,
    specialty: node.spec.specialty || null,
    location: node.spec.location,
  }));
  const origin = 'https://home.local';
  const key = join(dir, 'owner.key');
  try { writeFileSync(key, randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 }); }
  catch (err) { if (err.code !== 'EEXIST') throw err; }
  const token = readFileSync(key, 'utf8');
  if (!/^[a-f0-9]{64}$/.test(token)) throw Error('Invalid owner key');
  const woodToken = 'a'.repeat(64);
  const previousWood = process.env.WOOD_URL;
  const previousWindow = process.env.WINDOW_URL;
  process.env.WOOD_URL = nodes[0].baseUrl;
  process.env.WINDOW_URL = nodes.find(n => n.specialty)?.baseUrl || nodes[0].baseUrl;
  const user = homeServer(origin, token, options.transport ?? fetch, woodToken, join(dir, 'home.sqlite'), { nodes });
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
      for (const node of apps) node.child.kill();
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const cluster = await startCluster();
  console.log(JSON.stringify({ user: cluster.userBase, preview: 'http://127.0.0.1:8080/', nodes: cluster.nodes.map((n) => ({ nodeId: n.nodeId, baseUrl: n.baseUrl, participationLevel: n.participationLevel })) }, null, 2));
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => { await cluster.close(); process.exit(0); });
}
