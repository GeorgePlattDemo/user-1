// A projection of fictional Home-1 selections only. No household record or notes.
const triple = "PV-SB-OPT-TRIPLE";
const pins = ["catalogHash", "stockHash", "envelopeHash"];

export function requestFor(ids, upgrades, revision, revised, basis) {
  const units = ids.map(openingId => ({ unitId: openingId.replace("W-", "U-"), openingId }));
  const targets = units.filter(u => upgrades.includes(u.openingId)).map(u => u.unitId);
  return {
    jobId: "home-1-windows", revisionId: "r" + revision, purpose: "budget",
    sku: "PV-SB-WIN-DH-ENDURE", method: "insert", qty: units.length, units,
    optionSkus: targets.length ? [triple] : [], optionUnits: targets.length ? { [triple]: targets } : {},
    services: revised ? ["STANDARD_INSTALL_WINDOW"] : ["STANDARD_INSTALL_WINDOW", "FIELD_MEASURE"],
    ...(basis && Object.fromEntries(pins.map(k => [k, basis[k]]))),
  };
}

const same = (a, b) => Array.isArray(a) && a.length === b.length && b.every((v, i) => a[i] === v);
const cents = n => Number.isFinite(n) && n >= 0 && Number.isSafeInteger(Math.round(n * 100)) &&
  Math.round(n * 100) / 100 === n ? Math.round(n * 100) : NaN;

export function checkReply(job, { storeId, answer: a }) {
  function requireMatch(ok) {
    if (!ok) throw Error("Unmatched Store response");
  }
  requireMatch(storeId === "store-one-specialty-provia-sandbox" && a?.contractVersion === "store-answer-v1" &&
    a.jobId === job.jobId && a.revisionId === job.revisionId && a.priceBasis === "MODELED" &&
    pins.every(k => typeof a[k] === "string" && /^sha256:[a-f0-9]{64}$/.test(a[k])));
  if (a.status !== "SUPPORTABLE") {
    requireMatch(["UNRESOLVED", "REFUSED", "UNAVAILABLE"].includes(a.status));
    return { hold: a.status, code: a.refuseCode, message: a.refuseMessage };
  }
  requireMatch(a.purpose === "budget" && pins.every(k => !job[k] || job[k] === a[k]) &&
    a.units?.length === job.qty && job.units.every((u, i) =>
      u.unitId === a.units[i].unitId && u.openingId === a.units[i].openingId));
  const targets = job.optionUnits[triple];
  const scope = [
    ["specialty", job.sku, "unit", job.qty],
    ...(targets ? [["option", triple, "unit", targets.length]] : []),
    ...job.services.map(id => id === "FIELD_MEASURE" ?
      ["service", id, "visit", 1] : ["service", id, "opening", job.qty]),
  ];
  requireMatch(Array.isArray(a.lines) && a.lines.length === scope.length);
  // Reject inconsistent receipts. Only the attributed Store figures are displayed.
  let sum = 0;
  for (const [kind, id, unit, qty] of scope) {
    const l = a.lines.find(l => l.kind === kind && (kind === "service" ? l.serviceId : l.sku) === id);
    requireMatch(l && l.billingUnit === unit && l.qty === qty &&
      (kind !== "option" || same(l.unitIds, targets)) &&
      cents(l.lineTotalUsd) === cents(l.unitPriceUsd) * qty);
    sum += cents(l.lineTotalUsd);
  }
  requireMatch(sum === cents(a.totalUsd));
  return { job, storeId, answer: a };
}

export function hosted() {
  return Boolean(document.querySelector('meta[name="home-budget"][content="same-origin"]'));
}

export async function evaluate(job) {
  const result = await fetch(hosted() ? "/v1/home-1/window-budget" : "http://127.0.0.1:8092/v1/home-1/window-budget", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(job),
    credentials: "omit", referrerPolicy: "no-referrer", redirect: "error", cache: "no-store",
    signal: AbortSignal.timeout(6000),
  });
  if (!result.ok) throw Error("Store unavailable");
  return checkReply(job, await result.json());
}
