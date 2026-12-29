export const library = [
  "Start your own",
  "Critical fit",
  "Space utilization",
  "Outdoor build",
  "Playhouse arched window",
];
export const trail = [
  "Intent",
  "The bench",
  "The Store answers",
  "Your call",
  "We cut it",
  "Pick up & build",
];
export const funding = [
  "Self-pay",
  "Escrow under consideration",
  "Card",
  "Home equity line",
  "Equity loan",
  "Project-backed financing research only",
];
export const fields = [
  [
    "Property & ownership",
    "Where is the home and who may act for it?",
    [
      "Property address",
      "Role or delegation",
      "Parcel ID",
      "County and jurisdiction",
      "Deed reference",
      "Year built",
      "Heated area (sq ft)",
      "Lot size (acres)",
      "Bedrooms",
      "Bathrooms",
      "Last sale date",
      "Last sale price (USD)",
    ],
  ],
  [
    "Permits & disclosures",
    "Keep the date and issuing authority with each entry.",
    [
      "Roof permit",
      "Heating and cooling permit",
      "Other permits",
      "Inspection history",
      "Seller disclosure",
      "Lead status or report",
      "Known issues",
      "Survey and easements",
      "Drainage and surface limits",
      "Prior work and warranties",
    ],
  ],
  [
    "Envelope & measurements",
    "Record units, location and reference surfaces. Enter report references only.",
    [
      "Roof area and pitch",
      "Facade and takeoff",
      "Window openings",
      "Door openings",
      "Finished sill height",
      "Room dimensions",
      "Alcove geometry",
      "Floor slope and datum",
      "Trim and obstructions",
      "Deck span and joists",
      "Patio footprint",
      "Plans and capture references",
    ],
  ],
  [
    "Funding & proof",
    "A preference is optional. Do not enter financial account details.",
    [
      "Funding preference",
      "Scope and cost comparisons",
      "Escrow conditions",
      "Rebate criteria and product evidence",
      "Prior condition and loss date",
      "Cause and restoration evidence",
      "Supporting reports",
    ],
  ],
  [
    "Sharing preferences",
    "Private by default. Preferences are revocable here and grant no access.",
    [],
  ],
  [
    "Ideas & projects",
    "Start with one idea. Select a project only when you want it on your table.",
    [
      "What would you change?",
      "Why does it matter?",
      "Private budget ceiling (USD)",
    ],
  ],
];
export const channels = [
  "Scope and price",
  "Crew and performance",
  "Friends and family",
  "Neighborhood pool",
  "Broader patterns",
];
export const statuses = [
  "Reported",
  "Estimated",
  "Dated",
  "Conflicting",
  "Owner checked",
  "Unknown",
];
export const sources = [
  "Owner entry",
  "Assessor",
  "Deed",
  "Permit office",
  "Seller disclosure",
  "Inspection",
  "Appraisal",
  "Survey",
  "Builder plan",
  "Warranty",
  "Prior project",
  "EagleView report",
  "Hover report",
  "Scan-to-Build capture",
  "Other authorized report",
];
export const types = [
  ...library,
  "Windows",
  "Doors",
  "Siding",
  "Roofing",
  "Deck",
  "Patio",
  "Other",
];
export const choices = {
  "Critical fit": ["Finish, joinery and clearance", "Capture reference"],
  Windows: [
    "Insert or full frame",
    "Frame material",
    "Thermal target and evidence",
    "Opening reference",
  ],
  Deck: [
    "Ledger repair, free-standing or replacement",
    "Span, flashing and review",
  ],
  Patio: ["Dimensions and surface", "Easement and coverage review"],
};
export const details = [
  "Room or location",
  "Why this candidate?",
  "Related projects",
  "Required measurements",
  "Professional review needed",
  "Proof required",
  "Funding",
  "Open questions",
  "Reference or document",
];
export const prompts = [
  "Which record identifies this parcel? Record the source and the role you hold. Neither establishes authority here.",
  "Do permit dates agree with the disclosure? Retain both accounts and flag gaps for review.",
  "Is this the finished surface or the rough opening? Compare measurements taken before and after any work.",
  "What proof might you need later? You can leave funding undecided.",
  "Who needs which facts, for what purpose and until when? No information is transmitted here.",
  "What result would satisfy you? For example, decide whether the shelves must be level before choosing the tools.",
];
export const labels = fields.flatMap((x) => x[2]);
// Archived evidence, never an executable Store work package or commercial authority.
export const woodBuildTypes = Object.freeze({
  "start-own": "Start your own", alcove: "Critical fit",
  "window-seat": "Space utilization", outdoor: "Outdoor build",
  playhouse: "Playhouse arched window", "registered-components": "Start your own"
});
export function checkWoodBuild(build) {
  const object = x => x && typeof x === "object" && !Array.isArray(x);
  const str = x => typeof x === "string" && x.length > 0 && x.length <= 1500;
  const reject = () => { throw Error("Invalid or unidentified woodworking version. Nothing was saved."); };
  if (!object(build) || Object.keys(build).sort().join("|") !==
      "answer|capturedAt|definition|physicalRelease|revision|schema|services|tile" ||
      build.schema !== "stb-home-build-v1" || build.physicalRelease !== false ||
      !Object.hasOwn(woodBuildTypes, build.tile) || !str(build.capturedAt) ||
      !Number.isFinite(Date.parse(build.capturedAt)) || !object(build.revision) ||
      build.revision.tileId !== build.tile || !str(build.revision.definitionRevisionId) ||
      !object(build.revision.facts) || !Object.keys(build.revision.facts).length ||
      (build.definition !== null && !object(build.definition)) ||
      (build.answer !== null && (!object(build.answer) ||
        build.answer.definitionRevisionId !== build.revision.definitionRevisionId)) ||
      !Array.isArray(build.services) || !build.services.every(str)) reject();
  // Reject any non-JSON or excessively deep object rather than interpreting it.
  function json(value, depth = 0) {
    if (depth > 40) reject();
    if (value === null || typeof value === "boolean" || typeof value === "string" ||
        (typeof value === "number" && Number.isFinite(value))) return;
    if (Array.isArray(value)) return value.forEach(v => json(v, depth + 1));
    if (!object(value) || ![Object.prototype, null].includes(Object.getPrototypeOf(value))) reject();
    for (const [k, v] of Object.entries(value)) {
      if (["__proto__", "prototype", "constructor"].includes(k)) reject();
      json(v, depth + 1);
    }
  }
  json(build);
  if (new TextEncoder().encode(JSON.stringify(build)).length > 1000000) reject();
  return build;
}
export function appendWoodBuild(record, build, target, title, at) {
  checkWoodBuild(build);
  const type = woodBuildTypes[build.tile];
  if (target === null) {
    target = record.projects.length;
    record.projects.push({type, name:title, active:true, at,
      notes:Object.fromEntries([...details, ...(choices[type] || [])].map(key => [key, ""]))});
  } else if (!Number.isInteger(target) || record.projects[target]?.type !== type) {
    throw Error("Choose a matching woodworking project.");
  }
  record.projects[target].active = true;
  const basis = designs(record, target).length + 1;
  record.activity.push({at, project:target, stage:1, basis,
    note:"Woodworking version saved · " + (build.answer ? "Store response archived" : "No current Store response"),
    ref:"Scan-to-Build · " + build.revision.definitionRevisionId, woodBuild:structuredClone(build)});
  return target;
}
export const blank = () => ({
  schema: "user-1/home-1/v2",
  activity: [],
  facts: [],
  preferences: [],
  projects: [],
  confirmations: [],
});
export const latest = (r, k) => r.facts.findLast((f) => f.key === k);
export function summary(r) {
  const current = labels.map((k) => latest(r, k));
  const unknown = labels.filter(
    (k, i) => !current[i] || current[i].status === "Unknown",
  );
  return {
    unknown,
    conflicts: current
      .filter((f) => f?.status === "Conflicting")
      .map((f) => f.key),
    recorded: labels.length - unknown.length,
    active: r.projects.filter((p) => p.active).length,
  };
}
export function check(r) {
  const assert = (b) => {
    if (!b)
      throw Error("Invalid Home-1 record. Your open record was preserved.");
  };
  const exact = (o, keys) =>
    assert(
      o &&
        typeof o === "object" &&
        !Array.isArray(o) &&
        Object.keys(o).sort().join("|") === keys.slice().sort().join("|") &&
        keys.every((k) => Object.hasOwn(o, k)),
    );
  const str = (x) => typeof x === "string" && x.length <= 1500;
  const time = (x) => str(x) && Number.isFinite(Date.parse(x));
  exact(r, Object.keys(blank()));
  assert(r.schema === blank().schema);
  for (const a of [r.facts, r.preferences, r.projects, r.confirmations])
    assert(Array.isArray(a) && a.length <= 5000);
  for (const f of r.facts) {
    exact(f, ["key", "value", "source", "date", "ref", "status", "at"]);
    assert(
      labels.includes(f.key) &&
        str(f.value) &&
        sources.includes(f.source) &&
        str(f.ref) &&
        statuses.includes(f.status) &&
        time(f.at) &&
        (f.date === "" || (time(f.date) && /^\d{4}-\d\d-\d\d$/.test(f.date))) &&
        (f.status === "Unknown" ? !f.value : f.value.trim()) &&
        (f.status !== "Owner checked" || (f.date && f.ref.trim())),
    );
  }
  for (const p of r.preferences) {
    exact(p, ["channel", "purpose", "until", "enabled", "at"]);
    assert(
      channels.includes(p.channel) &&
        str(p.purpose) &&
        typeof p.enabled === "boolean" &&
        time(p.at) &&
        (p.until === "" || time(p.until)) &&
        (!p.enabled || p.purpose.trim()),
    );
  }
  for (const p of r.projects) {
    exact(p, ["type", "name", "notes", "active", "at"]);
    assert(
      types.includes(p.type) &&
        str(p.name) &&
        p.name.trim() &&
        typeof p.active === "boolean" &&
        time(p.at),
    );
    exact(p.notes, [...details, ...(choices[p.type] || [])]);
    assert(Object.values(p.notes).every(str));
  }
  for (const c of r.confirmations) {
    exact(c, ["at", "facts", "preferences", "projects", "active"]);
    assert(time(c.at));
    for (const k of ["facts", "preferences", "projects"])
      assert(Number.isInteger(c[k]) && c[k] >= 0 && c[k] <= r[k].length);
    assert(
      Array.isArray(c.active) &&
        c.active.every((i) => Number.isInteger(i) && i >= 0 && i < c.projects),
    );
  }
  assert(Array.isArray(r.activity) && r.activity.length <= 5000);
  const versions = new Map();
  for (const e of r.activity) {
    exact(e, ["at", "project", "stage", "note", "ref", "basis",
      ...(Object.hasOwn(e, "woodBuild") ? ["woodBuild"] : [])]);
    assert(
      time(e.at) &&
        Number.isInteger(e.project) &&
        e.project >= 0 &&
        e.project < r.projects.length,
    );
    assert(
      Number.isInteger(e.stage) && e.stage >= 0 && e.stage < stages.length,
    );
    assert(str(e.note) && e.note.trim() && str(e.ref));
    if (Object.hasOwn(e, "woodBuild")) {
      assert(e.stage === 1 && woodBuildTypes[checkWoodBuild(e.woodBuild).tile] === r.projects[e.project].type);
    }
    const count = versions.get(e.project) || 0;
    if (e.stage === 1) {
      assert(e.basis === count + 1);
      versions.set(e.project, count + 1);
    } else
      assert(Number.isInteger(e.basis) && e.basis >= 0 && e.basis <= count);
  }
  return r;
}

export const stages = [
  [
    "Research",
    "Source or reading reference",
    "Which information comes from the owner, and what still needs checking?",
  ],
  [
    "Design",
    "Measurement or evidence reference",
    "Which requirements changed? Check units, dates and reference surfaces before reusing a dimension.",
  ],
  [
    "Quote / Shop",
    "Supplier or refusal reference",
    "Are scope, materials, labor and exclusions comparable? Identify what remains unresolved.",
  ],
  [
    "Purchase",
    "Decision or terms reference",
    "Which conditions remain open? Never enter payment credentials. A note cannot place an order.",
  ],
  [
    "Fulfillment",
    "Delivery, inspection or warranty reference",
    "Compare delivered work with the agreed scope. Keep defects and follow-up dates visible.",
  ],
];
export function upgrade(record) {
  if (
    record?.schema === "user-1/home-1/v1" &&
    !Object.hasOwn(record, "activity")
  ) {
    return check({ ...record, schema: blank().schema, activity: [] });
  }
  return check(record);
}
export function designs(record, id) {
  return record.activity.filter((e) => e.project === id && e.stage === 1);
}
