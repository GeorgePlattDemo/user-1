// Persistent home digital twin. Seeded fictional profile, guest promotion, room and opening edits.
import { braces } from './wood-contract.mjs';
import { DatabaseSync } from 'node:sqlite';
import { check } from './model.mjs';
import { buildWorkPackage, validateWorkPackage } from './work-package.mjs';

const at = '2026-06-01T15:00:00.000Z';
function braceFeatures(length) {
  const { demand } = braces('brace', 'r1', length);
  return { quantity: demand.parts.length, angle: demand.sawAngleDeg, plane: demand.cutPlane,
    ends: demand.endRelation, datum: demand.lengthDatum, spotXIn: demand.parts[0].features[0].xIn };
}
const day = '2026-06-01';

function fact(key, value, ref) {
  return { key, value, source: 'Owner entry', date: day, ref, status: 'Owner checked', at };
}
function baseNotes(extra = {}) {
  return {
    'Room or location': '',
    'Why this candidate?': '',
    'Related projects': '',
    'Required measurements': '',
    'Professional review needed': '',
    'Proof required': '',
    Funding: '',
    'Open questions': '',
    'Reference or document': '',
    ...extra,
  };
}

export function seedTwin(ownerId = 'home-1') {
  const record = {
    schema: 'user-1/home-1/v2',
    activity: [],
    preferences: [{ channel: 'Scope and price', purpose: '', until: '', enabled: false, at }],
    confirmations: [],
    facts: [
      fact('Property address', '14 Fictional Ridge, Greensboro, NC', 'parcel-seed'),
      fact('Parcel ID', 'NC-FICTION-014', 'parcel-seed'),
      fact('Room dimensions', 'Living room 216 x 168 x 96 in; Kitchen 144 x 120 x 96 in', 'room-living'),
      fact('Alcove geometry', 'Living room alcove uprights 72 in, span 44 in, pine select', 'alcove-1'),
      fact('Window openings', 'W-001 living room 36 x 60 in, sill 30 in', 'W-001'),
      fact('Door openings', 'D-001 kitchen 36 x 80 in', 'D-001'),
      fact('Deck span and joists', 'Rear deck pine joist span 96 in, 2x6 section', 'deck-1'),
      fact('Finished sill height', 'W-001 finished sill 30 in above floor', 'W-001'),
    ],
    projects: [
      {
        type: 'Start your own', name: 'SPF brace pair', active: true, at,
        notes: baseNotes({
          'Room or location': 'Living room',
          'Why this candidate?': 'Two 16 inch braces',
          'Required measurements': '16 in finished length',
          'Open questions': 'Customer spots remain in the package',
        }),
      },
      {
        type: 'Critical fit', name: 'Pine alcove', active: false, at,
        notes: baseNotes({
          'Finish, joinery and clearance': 'Pins and a far-edge profile on the shelf strips',
          'Capture reference': 'alcove-1',
          'Room or location': 'Living room',
          'Required measurements': '72 in uprights',
        }),
      },
      {
        type: 'Deck', name: 'Rear pine deck', active: false, at,
        notes: baseNotes({
          'Ledger repair, free-standing or replacement': 'Free-standing',
          'Span, flashing and review': '96 in pine joists',
          'Room or location': 'Rear yard',
          'Required measurements': '96 in span',
        }),
      },
      {
        type: 'Windows', name: 'Living room window', active: false, at,
        notes: baseNotes({
          'Insert or full frame': 'Insert',
          'Frame material': 'Vinyl',
          'Thermal target and evidence': 'Owner has not accepted a glass package',
          'Opening reference': 'W-001',
          'Room or location': 'Living room',
        }),
      },
      {
        type: 'Doors', name: 'Kitchen door', active: false, at,
        notes: baseNotes({
          'Room or location': 'Kitchen',
          'Required measurements': 'D-001 36 x 80 in',
          'Reference or document': 'D-001',
        }),
      },
      {
        type: 'Other', name: 'Assembly referral', active: false, at,
        notes: baseNotes({
          'Room or location': 'Living room',
          'Why this candidate?': 'Owner-supplied parts, independent assembly',
          'Professional review needed': 'triad-assembly',
        }),
      },
      {
        type: 'Windows', name: 'Sill check at the same opening', active: false, at: '2026-08-01T15:00:00.000Z',
        notes: baseNotes({
          'Insert or full frame': 'Not a replacement',
          'Frame material': 'Existing',
          'Thermal target and evidence': 'No new glass package',
          'Opening reference': 'W-001',
          'Room or location': 'Living room',
          'Related projects': 'Living room window',
          'Open questions': 'Same opening, later review. No new measurement is accepted yet.',
        }),
      },
    ],
  };
  check(record);
  return {
    schema: 'home-digital-twin-v1',
    ownerId,
    seeded: true,
    record,
    rooms: [
      { id: 'room-living', name: 'Living room', level: 'main', lengthIn: 216, widthIn: 168, heightIn: 96 },
      { id: 'room-kitchen', name: 'Kitchen', level: 'main', lengthIn: 144, widthIn: 120, heightIn: 96 },
    ],
    openings: [
      { id: 'W-001', roomId: 'room-living', kind: 'window', widthIn: 36, heightIn: 60, sillHeightIn: 30 },
      { id: 'D-001', roomId: 'room-kitchen', kind: 'door', widthIn: 36, heightIn: 80, sillHeightIn: 0 },
    ],
    packages: [
      {
        projectIndex: 0, kind: 'wood-brace', species: 'spf', requestedSpecies: 'spf',
        lengthIn: 16, widthIn: 3.5, thicknessIn: 1.5, grade: 'construction', revisionId: 'r1',
        machining: braceFeatures(16),
        operations: ['MITER_LIMITED', 'SPOT_ON_LOCATION'],
        measurementKeys: ['Room dimensions'],
        entityRef: 'room-living',
        laborIncluded: ['crosscut', 'miter'], laborRequested: ['spot'],
        exclusions: ['assembly', 'finish'],
      },
      {
        projectIndex: 1, kind: 'wood-alcove', species: 'pine', requestedSpecies: 'pine',
        lengthIn: 72, widthIn: 7.25, thicknessIn: 0.75, grade: 'select', revisionId: 'r1',
        machining: { mode: 'PARENT_FAR_EDGE_ONLY', removalIn: 0.5, pathLengthIn: 44, totalDepthIn: 0.75 },
        operations: ['CROSSCUT', 'SPOT_ON_LOCATION', 'MILL_LONGITUDINAL_PROFILE'],
        measurementKeys: ['Alcove geometry'],
        entityRef: 'alcove-1',
        laborIncluded: ['crosscut'], laborRequested: ['spot', 'profile'],
        exclusions: ['install'],
      },
      {
        projectIndex: 2, kind: 'outdoor', species: 'pine', requestedSpecies: 'pine',
        lengthIn: 96, widthIn: 5.5, thicknessIn: 1.5,
        operations: ['CROSSCUT'],
        measurementKeys: ['Deck span and joists'],
        entityRef: 'deck-1',
        laborIncluded: ['crosscut'], laborRequested: [],
        exclusions: ['ledger attachment', 'flashing'],
      },
      {
        projectIndex: 3, kind: 'window', openingId: 'W-001',
        operations: [], measurementKeys: ['Window openings', 'Finished sill height'],
        laborIncluded: [], laborRequested: ['WINDOW_INSTALL'],
        exclusions: ['interior casing'], providerId: 'gate-city-install', services: ['WINDOW_INSTALL'],
      },
      {
        projectIndex: 4, kind: 'door', openingId: 'D-001',
        operations: [], measurementKeys: ['Door openings'],
        laborIncluded: [], laborRequested: ['DOOR_INSTALL'],
        exclusions: ['storm door'], providerId: 'gate-city-install', services: ['DOOR_INSTALL'],
      },
      {
        projectIndex: 5, kind: 'service-referral',
        operations: [], measurementKeys: ['Room dimensions'],
        entityRef: 'room-living',
        laborIncluded: [], laborRequested: ['ASSEMBLY'],
        exclusions: ['material supply'], providerId: 'triad-assembly', services: ['ASSEMBLY'],
      },
    ],
    promotionNotes: [],
    links: [
      { id: 'use-window', openingId: 'W-001', projectIndex: 3, at, note: 'Window project on W-001' },
      { id: 'use-sill', openingId: 'W-001', projectIndex: 6, at: '2026-08-01T15:00:00.000Z', note: 'Later sill review on the same opening' },
    ],
    utility: [
      { id: 'bill-2026-06', periodStart: '2026-05-15', periodEnd: '2026-06-14', kwh: 840, rateCents: 12, totalCents: 10080, source: 'Fictional bill', connected: false },
    ],
    utilityDecisions: [],
  };
}

function assertRoom(room) {
  if (!room || !/^room-[a-z0-9-]{1,40}$/.test(room.id) || typeof room.name !== 'string' || !room.name.trim()) {
    throw Error('MISSING_REQUIRED_FACT');
  }
  for (const key of ['lengthIn', 'widthIn', 'heightIn']) {
    if (!(typeof room[key] === 'number' && room[key] > 0 && room[key] < 2000)) throw Error('INVALID_QUANTITY');
  }
}
function assertOpening(opening, rooms) {
  if (!opening || !/^[WD]-\d{3}$/.test(opening.id) || !['window', 'door'].includes(opening.kind)) throw Error('MISSING_REQUIRED_FACT');
  if (!rooms.some((r) => r.id === opening.roomId)) throw Error('MISSING_REQUIRED_FACT');
  for (const key of ['widthIn', 'heightIn']) {
    if (!(typeof opening[key] === 'number' && opening[key] > 0 && opening[key] < 240)) throw Error('INVALID_QUANTITY');
  }
}

export function openTwin(file) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS twin(owner TEXT PRIMARY KEY, data TEXT NOT NULL, updated INTEGER);
    CREATE TABLE IF NOT EXISTS guest(id TEXT PRIMARY KEY, data TEXT NOT NULL, promoted INTEGER NOT NULL, owner TEXT);`);
  const api = {
    db,
    load(ownerId = 'home-1') {
      const row = db.prepare('SELECT data FROM twin WHERE owner=?').get(ownerId);
      return row ? JSON.parse(row.data) : null;
    },
    save(twin) {
      check(twin.record);
      db.prepare('INSERT OR REPLACE INTO twin VALUES(?,?,?)').run(twin.ownerId, JSON.stringify(twin), Date.now());
      return twin;
    },
    ensure(ownerId = 'home-1') {
      return api.load(ownerId) || api.save(seedTwin(ownerId));
    },
    defineBrace(ownerId, { lengthIn, species, grade }) {
      if (!Number.isFinite(lengthIn) || lengthIn <= 0 || ![species, grade].every(v => /^[a-z0-9-]{1,32}$/.test(v)))
        throw Error('Invalid brace definition');
      const twin = api.ensure(ownerId);
      const brace = twin.packages.find(p => p.kind === 'wood-brace');
      Object.assign(brace, { lengthIn, species, requestedSpecies: species, grade,
        revisionId: 'r' + (Number((brace.revisionId || 'r1').slice(1)) + 1),
        machining: braceFeatures(lengthIn) });
      return api.save(twin);
    },
    saveRoom(ownerId, room) {
      const twin = api.ensure(ownerId);
      assertRoom(room);
      const next = { id: room.id, name: room.name.trim(), level: room.level || 'main', lengthIn: room.lengthIn, widthIn: room.widthIn, heightIn: room.heightIn };
      const i = twin.rooms.findIndex((r) => r.id === next.id);
      if (i >= 0) twin.rooms[i] = next; else twin.rooms.push(next);
      twin.record.facts.push(fact('Room dimensions', `${next.name}: ${next.lengthIn} x ${next.widthIn} x ${next.heightIn} in`, next.id));
      twin.record.facts.at(-1).at = new Date().toISOString();
      twin.record.facts.at(-1).date = new Date().toISOString().slice(0, 10);
      return api.save(twin);
    },
    saveOpening(ownerId, opening) {
      const twin = api.ensure(ownerId);
      assertOpening(opening, twin.rooms);
      const next = {
        id: opening.id, roomId: opening.roomId, kind: opening.kind,
        widthIn: opening.widthIn, heightIn: opening.heightIn,
        sillHeightIn: Number.isFinite(opening.sillHeightIn) ? opening.sillHeightIn : 0,
      };
      const i = twin.openings.findIndex((o) => o.id === next.id);
      if (i >= 0) twin.openings[i] = next; else twin.openings.push(next);
      const key = next.kind === 'window' ? 'Window openings' : 'Door openings';
      twin.record.facts.push(fact(key, `${next.id} ${next.widthIn} x ${next.heightIn} in`, next.id));
      twin.record.facts.at(-1).at = new Date().toISOString();
      twin.record.facts.at(-1).date = new Date().toISOString().slice(0, 10);
      const spec = twin.packages.find((p) => p.openingId === next.id);
      if (spec) spec.measurementKeys = [...new Set([...(spec.measurementKeys || []), key])];
      return api.save(twin);
    },
    saveGuest(session, ownerId = 'home-1') {
      if (!session || !/^guest-[a-z0-9-]{1,40}$/.test(session.id)) throw Error('MISSING_REQUIRED_FACT');
      const rooms = session.rooms || [];
      const openings = session.openings || [];
      rooms.forEach(assertRoom);
      openings.forEach((o) => assertOpening(o, rooms));
      const stored = { id: session.id, play: session.play || null, rooms, openings, promoted: false, ownerId: null };
      db.prepare('INSERT OR REPLACE INTO guest VALUES(?,?,0,NULL)').run(ownerId + ':' + session.id, JSON.stringify(stored));
      return stored;
    },
    guest(id, ownerId = 'home-1') {
      const row = db.prepare('SELECT data FROM guest WHERE id=?').get(ownerId + ':' + id);
      return row ? JSON.parse(row.data) : null;
    },
    promoteGuest(guestId, ownerId = 'home-1') {
      const guest = api.guest(guestId, ownerId);
      if (!guest || guest.promoted) throw Error('CONSENT_OR_SCOPE_REQUIRED');
      const twin = api.ensure(ownerId);
      for (const room of guest.rooms) {
        if (twin.rooms.some((r) => r.id === room.id)) {
          twin.promotionNotes.push({ guestId, fact: room.id, message: 'Owner room kept. Guest collision not applied.' });
          continue;
        }
        twin.rooms.push(room);
        twin.record.facts.push(fact('Room dimensions', `${room.name}: ${room.lengthIn} x ${room.widthIn} x ${room.heightIn} in`, room.id));
      }
      for (const opening of guest.openings) {
        if (twin.openings.some((o) => o.id === opening.id)) {
          twin.promotionNotes.push({ guestId, fact: opening.id, message: 'Owner opening kept. Guest collision not applied.' });
          continue;
        }
        if (!twin.rooms.some((r) => r.id === opening.roomId)) throw Error('MISSING_REQUIRED_FACT');
        twin.openings.push(opening);
        const key = opening.kind === 'window' ? 'Window openings' : 'Door openings';
        twin.record.facts.push(fact(key, `${opening.id} ${opening.widthIn} x ${opening.heightIn} in`, opening.id));
      }
      guest.promoted = true;
      guest.ownerId = ownerId;
      db.prepare('UPDATE guest SET data=?, promoted=1, owner=? WHERE id=?').run(JSON.stringify(guest), ownerId, ownerId + ':' + guestId);
      return api.save(twin);
    },
    linkOpening(ownerId, link) {
      const twin = api.ensure(ownerId);
      if (!link || !twin.openings.some((row) => row.id === link.openingId)) throw Error('MISSING_REQUIRED_FACT');
      if (!Number.isInteger(link.projectIndex) || !twin.record.projects[link.projectIndex]) throw Error('MISSING_REQUIRED_FACT');
      twin.links = twin.links || [];
      twin.links.push({
        id: String(link.id || 'use-' + twin.links.length),
        openingId: link.openingId,
        projectIndex: link.projectIndex,
        at: new Date().toISOString(),
        note: String(link.note || '').slice(0, 200),
      });
      return api.save(twin);
    },
    addBill(ownerId, bill) {
      const twin = api.ensure(ownerId);
      if (!bill || !bill.id || !/^\d{4}-\d\d-\d\d$/.test(bill.periodStart) || !/^\d{4}-\d\d-\d\d$/.test(bill.periodEnd)) throw Error('MISSING_REQUIRED_FACT');
      for (const key of ['kwh', 'rateCents', 'totalCents']) {
        if (!Number.isSafeInteger(bill[key]) || bill[key] < 0) throw Error('INVALID_QUANTITY');
      }
      twin.utility = twin.utility || [];
      if (twin.utility.some((row) => row.id === bill.id)) throw Error('REVISION_STALE');
      twin.utility.push({
        id: bill.id, periodStart: bill.periodStart, periodEnd: bill.periodEnd,
        kwh: bill.kwh, rateCents: bill.rateCents, totalCents: bill.totalCents,
        source: 'Fictional bill', connected: false,
      });
      return api.save(twin);
    },
    decideBill(ownerId, decision) {
      const twin = api.ensure(ownerId);
      const allowed = new Set(['dismiss', 'ask-for-evidence', 'keep']);
      if (!decision || !allowed.has(decision.choice) || !decision.billId) throw Error('MISSING_REQUIRED_FACT');
      if (!twin.utility.some((row) => row.id === decision.billId)) throw Error('MISSING_REQUIRED_FACT');
      twin.utilityDecisions = twin.utilityDecisions || [];
      twin.utilityDecisions.push({
        billId: decision.billId, choice: decision.choice, at: new Date().toISOString(),
        purchase: false, diagnosis: false, disclosure: false,
      });
      return api.save(twin);
    },
    export(ownerId = 'home-1', contracts = null) {
      const twin = api.ensure(ownerId);
      const packages = twin.packages.map((p) => buildWorkPackage(twin, p.projectIndex));
      return { twin, packages, specSummary: specSummary(twin, contracts) };
    },
    close() { db.close(); },
  };
  api.ensure('home-1');
  return api;
}

export function specSummary(twin, contracts = null) {
  const packages = twin.packages.map((p) => buildWorkPackage(twin, p.projectIndex));
  return {
    schema: 'home-spec-summary-v1',
    ownerId: twin.ownerId,
    seeded: twin.seeded === true,
    rooms: twin.rooms.map((r) => ({ id: r.id, name: r.name, lengthIn: r.lengthIn, widthIn: r.widthIn, heightIn: r.heightIn })),
    openings: twin.openings.map((o) => ({ id: o.id, roomId: o.roomId, kind: o.kind, widthIn: o.widthIn, heightIn: o.heightIn })),
    projects: packages.map((p) => {
      const verdict = contracts ? validateWorkPackage(p, contracts) : null;
      return {
        projectIndex: p.projectIndex,
        name: p.projectName,
        kind: p.kind,
        species: p.definition.species,
        requestedSpecies: p.definition.requestedSpecies,
        services: p.definition.services,
        unresolved: verdict ? verdict.refusals.map((r) => r.code) : p.unresolved.map((u) => u.code),
      };
    }),
  };
}
