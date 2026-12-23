import { requestFor, evaluate, hosted } from "./window-request.mjs";

const escapeText = value => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const expected = "dd14d7d07adffe79b2549cdb1ce6f562ff38327d3c9d757233b42d461409fc2f";
const pilot = ["W-003", "W-007", "W-014"];
const rows = [
  ["Living room", "N", 32, 36], ["Living room", "N", 32, 36],
  ["Back bedroom · left", "W", 36, 40], ["Office", "E", 28, 32],
  ["Kitchen", "S", 36, 40], ["Dining room", "S", 34, 38],
  ["Back bedroom · right", "W", 36, 40], ["Bath", "E", 24, 28],
  ["Hall", "N", 24, 28], ["Front bedroom", "N", 32, 36],
  ["Front bedroom", "E", 32, 36], ["Den", "S", 36, 40],
  ["Den", "W", 36, 40], ["Stair landing", "W", 36, 44],
];
export const openings = rows.map(([room, face, nominal, exterior], i) => ({
  id: "W-" + String(i + 1).padStart(3, "0"), room, face, nominal, exterior,
  // Same-basis conflict on W-014 is distinct from a difference between datums.
  amendedNominal: i === 13 ? 40 : null,
}));

export async function verifyFixture(bytes) {
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  const hex = Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, "0")).join("");
  if (hex !== expected) throw Error("Store snapshot changed");
  return JSON.parse(new TextDecoder().decode(bytes)).scenarios;
}

export function compatible(notes) {
  const method = notes["Insert or full frame"];
  const frame = notes["Frame material"];
  return (!method || method === "Insert / pocket replacement") && (!frame || frame === "Vinyl");
}

export function match(scenarios, selection, revision) {
  const s = scenarios.find(item => item.job.revisionId === revision);
  if (!s || s.answer.jobId !== s.job.jobId || s.answer.revisionId !== revision ||
      s.answer.status !== "SUPPORTABLE" || s.answer.priceBasis !== "MODELED" ||
      s.answer.purpose !== "budget" || selection.length !== s.job.units.length ||
      new Set(selection).size !== selection.length ||
      !s.job.units.every(u => selection.includes(u.openingId))) return null;
  return s;
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
function budget(s) {
  const { answer, job } = s;
  const targets = job.units.filter(u => (job.optionUnits["PV-SB-OPT-TRIPLE"] || []).includes(u.unitId));
  return `<div class="wp-budget"><small>Store One · ProVia sandbox · ${job.revisionId} · MODELED</small>
    <h3>${usd.format(answer.totalUsd)} · Budget only</h3>
    <p>Endure double-hung inserts · Triple-pane on ${targets.map(u => u.openingId).join(", ") || "none"}</p>
    ${answer.lines.map(l => `<div class="wp-line"><span>${escapeText(l.label || l.description)}
      <small>${l.qty} × ${usd.format(l.unitPriceUsd)} per ${l.billingUnit}</small></span>
      <strong>${usd.format(l.lineTotalUsd)}</strong></div>`).join("")}
    <details><summary>Store source and pricing basis</summary>
      <small>${s.storeId} · ${answer.jobId} · ${answer.contractVersion}<br>
      Catalog ${answer.catalogHash}<br>Stock ${answer.stockHash}<br>Envelope ${answer.envelopeHash}</small>
    </details></div>`;
}

function connectedPanel(state, help, status, render) {
  const ids = state.ids;
  const revised = state.revised;
  const hold = state.result?.hold;
  const current = state.result?.answer;
  const canVisit = ids.length === pilot.length && pilot.every(id => ids.includes(id));
  const changed = ["SPECIALTY_BASIS_CHANGED", "ENVELOPE_VERSION_MISMATCH"].includes(state.result?.code);
  const guidance = hold ? "Resolve the Store hold before comparing budgets." :
    revised ? "Keep the landing separate. Confirm the two remaining openings with the provider." :
    state.visited ? "Review the flashing issue before narrowing the scope." :
    current ? "Check the glass quantities and the single visit line before field review." :
    "Choose which openings need triple-pane glass. Check the scope before sending.";
  if (help) status.insertAdjacentHTML("beforeend", "<aside>STB Helper · " + guidance + "</aside>");
  if (state.visited) {
    status.insertAdjacentHTML("beforeend", `<p class="wp-hold">Simulated field return · W-014 failed the sill flashing check and stays unresolved.
      W-003 and W-007 are candidates for inserts. Provider measurements and acceptance remain pending.</p>
      <details><summary>Superseded three-opening budget including one visit</summary>${budget(state.prior)}</details>`);
    if (!revised) {
      status.insertAdjacentHTML("beforeend", '<button data-pair>Review W-003 and W-007 only</button>');
      status.querySelector("[data-pair]").onclick = () => {
        state.revised = true;
        state.ids = pilot.slice(0, 2);
        render();
      };
      return;
    }
  }
  if (!ids.length) return;
  const preview = requestFor(ids, state.upgrades, state.serial + 1, revised, state.basis);
  status.insertAdjacentHTML("beforeend", `
    <fieldset><legend>Triple-pane glass · unchecked means standard</legend>
      ${ids.map(id => `<label><input type="checkbox" data-upgrade="${id}" ${state.upgrades.includes(id) ? "checked" : ""}> ${id}</label>`).join(" ")}
    </fieldset>
    <p>Vinyl double-hung inserts · standard installation · ${revised ? "prior visit excluded" : "one measurement visit"}.</p>
    <details><summary>Review exactly what will be sent to Store One</summary><pre></pre></details>
    <button class="primary" data-send ${state.pending ? "disabled" : ""}>${state.pending ? "Waiting for Store One…" :
      changed ? "Request fresh pricing on the new basis" : "Send sample for Store One budget"}</button>
    <p class="wp-hold">Professional site verification and acceptance required. No order authority.</p>`);
  status.querySelector("pre").textContent = JSON.stringify(preview, null, 2);
  for (const box of status.querySelectorAll("[data-upgrade]")) box.onchange = () => {
    state.upgrades = ids.filter(id => status.querySelector('[data-upgrade="' + id + '"]').checked);
    invalidate(state);
    render();
  };
  if (hold) {
    const reason = document.createElement("p");
    reason.className = "wp-hold";
    reason.textContent = [hold, state.result.code, state.result.message].filter(Boolean).join(" · ");
    status.append(reason);
  }
  if (current) {
    status.insertAdjacentHTML("beforeend", budget(state.result));
    if (canVisit) {
      status.insertAdjacentHTML("beforeend", '<button data-field>Simulate field return</button>');
      status.querySelector("[data-field]").onclick = () => {
        state.prior = state.result;
        state.visited = true;
        invalidate(state);
        render();
      };
    }
  }
  status.querySelector("[data-send]").onclick = async () => {
    state.serial++;
    const token = Symbol();
    state.pending = token;
    state.result = null;
    render();
    let result;
    try {
      result = await evaluate(preview);
    } catch {
      result = { hold: "Store unavailable or response failed validation. No current budget." };
    }
    if (state.pending !== token || !status.isConnected) return;
    state.pending = null;
    state.result = result;
    if (result.answer) state.basis = result.answer;
    if (["SPECIALTY_BASIS_CHANGED", "ENVELOPE_VERSION_MISMATCH"].includes(result.code)) state.basis = null;
    render();
  };
}

function invalidate(state) {
  state.result = null;
  state.pending = null;
}

export async function mount(el, state, notes, help) {
  state.ids ??= [...pilot];
  const connected = hosted() || location.origin === "http://127.0.0.1:8091";
  state.serial ??= 0;
  state.upgrades ??= [...pilot];
  state.pending = null;
  let scenarios;
  if (!connected) {
    const response = await fetch(new URL("./window-pilot.json", import.meta.url));
    if (!response.ok) throw Error("Snapshot unavailable");
    scenarios = await verifyFixture(await response.arrayBuffer());
  }
  el.innerHTML = `<h3>Window replacement · Home-1</h3>
    <p>Fictional exercise • ${hosted() ? "Private Store One · Send shares only the previewed fictional request through User-1. No orders." : connected ? "Local Store One · Send shares only the previewed fictional request with 127.0.0.1:8092. No orders." : "Offline Store One snapshots only. Nothing is sent or ordered."} This exercise resets on reload and stays outside your notes and export.</p>
    <p>Goal: improve afternoon comfort. Explore vinyl inserts in two bedroom openings and one stair landing.</p>
    ${help ? "<aside>STB Helper · Do all three windows get afternoon sun? The landing may have a different problem. Compare the two sources before requesting a visit.</aside>" : ""}
    <div class="row"><button data-reset>Load three openings</button><button data-clear>Clear</button></div>
    <details class="wp-list"><summary></summary>
    <p>Fictional builder schedule · page 47, 1974. Exterior report · elevation, 2026. Widths in inches. Nominal size and exterior trim span use different edges. Neither gives the order size.</p>
    ${openings.map(o => `<label><input type="checkbox" value="${o.id}">
      <span>${o.id} · ${o.room} · ${o.face}
      <small>Binder ${o.nominal}″ nominal · Exterior ${o.exterior}″ including trim</small>
      ${o.amendedNominal ? "<small>Conflict · Binder amendment p. 48 lists 40″ nominal. Verify on site.</small>" : ""}</span></label>`).join("")}
    </details>
    <div class="wp-status" aria-live="polite" aria-label="Modeled price and unresolved holds"></div>`;

  const boxes = [...el.querySelectorAll("input")];
  const status = el.querySelector(".wp-status");
  function render() {
    const ids = state.ids;
    boxes.forEach(b => {
      b.checked = ids.includes(b.value);
      b.disabled = Boolean(state.visited);
    });
    el.querySelector("[data-clear]").disabled = Boolean(state.visited);
    el.querySelector("[data-reset]").textContent = state.visited ? "Restart exercise" : "Load three openings";
    el.querySelector(".wp-list summary").textContent = "Select openings and compare sources · " + ids.length + " of 14";
    const selected = ids.join(", ") || "None selected";
    const conflict = ids.includes("W-014") ? "<p>W-014 · Conflicting nominal widths, 36″ and 40″. Order size unknown.</p>" : "";
    const preface = `<p>${selected}</p>${conflict}`;
    if (connected) {
      status.innerHTML = preface;
      if (!compatible(notes)) {
        invalidate(state);
        status.insertAdjacentHTML("beforeend", "<p>This exercise requires vinyl insert scope. No budget available.</p>");
        return;
      }
      connectedPanel(state, help, status, render);
      return;
    }
    const current = match(scenarios, ids, state.revised ? "r2" : state.mixed ? "mixed" : "r1");
    if (!compatible(notes) || !current) {
      status.innerHTML = preface + "<p>Budget unavailable for this selection. Samples cover the three listed openings with vinyl inserts and a revised pair after the visit. Other choices need a separate Store answer.</p>";
      return;
    }
    if (state.revised) {
      status.innerHTML = preface + budget(current) +
        `<p class="wp-hold">W-014 stays unresolved. Failed flashing needs a separate scope. The prior visit is excluded here. Provider reconfirmation and acceptance remain pending.</p>
        <details><summary>Earlier three-opening budget and visit charge</summary>
        ${budget(match(scenarios, pilot, state.mixed ? "mixed" : "r1"))}</details>`;
    } else if (state.visited) {
      status.innerHTML = preface + `<p class="wp-hold">Simulated visit · W-003 and W-007 cleared for inserts. W-014 failed the sill flashing check. The three-opening request is on hold.</p>
        <button data-revise class="primary">Review W-003 and W-007 only</button>
        <details><summary>Earlier budget · superseded</summary>${budget(current)}</details>`;
    } else {
      status.innerHTML = preface + `<button data-glass>${state.mixed ? "Upgrade all three" : "Upgrade bedroom glass only"}</button>` +
        budget(current) + `<p class="wp-hold">Site measurements and provider acceptance required. No order authority.</p>
        <button class="primary" data-visit>Simulate field return</button>`;
    }
  }
  function reset(ids) {
    invalidate(state);
    state.basis = state.prior = null;
    state.upgrades = [...ids];
    Object.assign(state, { ids, mixed: false, visited: false, revised: false });
    render();
  }
  boxes.forEach(b => b.onchange = () => {
    const ids = boxes.filter(x => x.checked).map(x => x.value);
    if (!connected) return reset(ids);
    invalidate(state);
    state.upgrades = ids.filter(id => !state.ids.includes(id) || state.upgrades.includes(id));
    state.ids = ids;
    render();
  });
  el.querySelector("[data-reset]").onclick = () => reset([...pilot]);
  el.querySelector("[data-clear]").onclick = () => reset([]);
  if (!connected) status.onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-glass")) state.mixed = !state.mixed;
    if (b.hasAttribute("data-visit")) state.visited = true;
    if (b.hasAttribute("data-revise")) {
      state.revised = true;
      state.ids = pilot.slice(0, 2);
    }
    render();
    status.scrollIntoView({block:"nearest"});
  };
  render();
}
