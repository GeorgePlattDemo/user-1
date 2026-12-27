// Canonical whole-of-home work package. Species is never rewritten.

export const packageSchema = 'work-package-v2';

const WOOD = new Set(['wood-brace', 'wood-alcove', 'outdoor']);
const OPENINGS = new Set(['window', 'door']);
const SERVICES = new Set(['trade-referral', 'service-referral']);

function measurementReady(row) {
  return row && row.key && row.source && row.date && row.status && row.status !== 'Unknown' && row.status !== 'Conflicting';
}

export function buildWorkPackage(twin, projectIndex, at = '2026-12-23T12:00:00.000Z') {
  const project = twin?.record?.projects?.[projectIndex];
  const spec = twin?.packages?.find((p) => p.projectIndex === projectIndex);
  if (!project || !spec) {
    throw Object.assign(new Error('MISSING_REQUIRED_FACT'), { refuseCode:'MISSING_REQUIRED_FACT' });
  }
  const keys = new Set(spec.measurementKeys || []);
  const ref = spec.entityRef || spec.openingId || null;
  const measurements = [];
  for (const key of keys) {
    const rows = ref
      ? twin.record.facts.filter((f) => f.key === key && f.ref === ref)
      : [];
    if (!rows.length) continue;
    const latest = rows[rows.length - 1];
    const conflict = rows.some((row) => row.value !== latest.value);
    measurements.push({
      key: latest.key, value: latest.value, source: latest.source, date: latest.date,
      ref: latest.ref, status: conflict ? 'Conflicting' : latest.status, at: latest.at,
      priorCount: rows.length - 1,
    });
  }
  const species = spec.species ?? null;
  const requestedSpecies = spec.requestedSpecies ?? species;
  const unresolved = [];
  if (species && requestedSpecies && species !== requestedSpecies) {
    unresolved.push({
      code: 'MATERIAL_NOT_IN_CATALOG',
      fact: 'species',
      message: 'Requested species does not match the declared species. Substitution refused.',
    });
  }
  return {
    schema: packageSchema,
    packageId: (twin.ownerId.startsWith('demo-') ? 'home-1' : twin.ownerId) + ':' + projectIndex,
    projectIndex,
    projectName: project.name,
    projectType: project.type,
    kind: spec.kind,
    revisionId: spec.revisionId ?? 'r1',
    definition: {
      ...(spec.grade !== undefined ? { grade: spec.grade } : {}),
      ...(spec.machining !== undefined ? { machining: structuredClone(spec.machining) } : {}),
      geometry: {
        lengthIn: spec.lengthIn ?? null,
        widthIn: spec.widthIn ?? null,
        thicknessIn: spec.thicknessIn ?? null,
        openingId: spec.openingId ?? null,
      },
      species,
      requestedSpecies,
      operations: [...(spec.operations || [])],
      providerId: spec.providerId ?? null,
      services: [...(spec.services || [])],
    },
    measurements,
    configuration: project.notes,
    laborScope: {
      included: [...(spec.laborIncluded || [])],
      requested: [...(spec.laborRequested || [])],
    },
    exclusions: [...(spec.exclusions || [])],
    unresolved,
    provenance: { recordSchema: twin.record.schema, exportedAt: at },
  };
}

export function validateWorkPackage(pkg, contracts) {
  const codes = contracts?.codes || {};
  const limits = contracts?.envelope?.limits || {};
  const operations = contracts?.envelope?.operations || {};
  const refusals = [];
  const add = (code, fact) => {
    if (!refusals.some((r) => r.code === code && r.fact === fact)) {
      refusals.push({ code, fact, message: codes[code] || code });
    }
  };
  if (!pkg || pkg.schema !== packageSchema) add('MISSING_REQUIRED_FACT', 'schema');
  const d = pkg?.definition || {};
  const geometry = d.geometry || {};
  if (d.species && d.requestedSpecies && d.species !== d.requestedSpecies) add('MATERIAL_NOT_IN_CATALOG', 'species');
  if (pkg?.measurements?.some(m => !measurementReady(m))) add('MISSING_REQUIRED_FACT', 'measurement');
  if (WOOD.has(pkg?.kind)) {
    if (!d.requestedSpecies || !d.operations?.length || ![geometry.widthIn,geometry.thicknessIn].every(v => v > 0))
      add('MISSING_REQUIRED_FACT','material or geometry');
    if (pkg.kind !== 'outdoor' && (!d.grade || !d.machining)) add('MISSING_REQUIRED_FACT','grade or machining');
    if (!d.species) add('MISSING_REQUIRED_FACT', 'species');
    else if (limits.unsupportedSpecies?.includes(d.species) || (limits.supportedSpecies && !limits.supportedSpecies.includes(d.species))) {
      add('SPECIES_NOT_OFFERED', 'species');
    }
    if (!(geometry.lengthIn > 0)) add('MISSING_REQUIRED_FACT', 'lengthIn');
    else if (geometry.lengthIn > limits.maxFinishedLengthIn || geometry.lengthIn > limits.maxStockLengthIn || geometry.lengthIn < limits.minFinishedLengthIn) {
      add('LENGTH_EXCEEDS_ENVELOPE', 'lengthIn');
    }
    if (geometry.widthIn != null && limits.maxWidthIn != null && geometry.widthIn > limits.maxWidthIn) add('WIDTH_EXCEEDS_ENVELOPE', 'widthIn');
    if (geometry.thicknessIn != null && limits.maxThicknessIn != null && geometry.thicknessIn > limits.maxThicknessIn) add('WIDTH_EXCEEDS_ENVELOPE', 'thicknessIn');
    for (const op of d.operations || []) {
      if (!operations[op]?.registered) add('OPERATION_NOT_REGISTERED', op);
    }
    if (!(pkg.measurements || []).some(measurementReady)) add('MISSING_REQUIRED_FACT', 'measurement');
  }
  if (OPENINGS.has(pkg?.kind)) {
    if (!geometry.openingId) add('MISSING_REQUIRED_FACT', 'openingId');
    const key = pkg.kind === 'window' ? 'Window openings' : 'Door openings';
    if (!(pkg.measurements || []).some((m) => m.ref === geometry.openingId || m.key === key)) add('MISSING_REQUIRED_FACT', 'opening');
    if (d.species && limits.unsupportedSpecies?.includes(d.species)) add('SPECIES_NOT_OFFERED', 'species');
  }
  if (SERVICES.has(pkg?.kind)) {
    if (!d.providerId) add('MISSING_REQUIRED_FACT', 'providerId');
    if (!d.services?.length) add('SERVICE_UNKNOWN', 'services');
    if (d.species) add('SERVICE_UNSUPPORTED', 'species');
  }
  for (const item of pkg?.unresolved || []) add(item.code, item.fact || 'package');
  return { ok: refusals.length === 0, refusals };
}
