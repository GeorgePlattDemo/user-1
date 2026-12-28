import "./intake-live.mjs";
import { stages, designs, upgrade, woodBuildTypes, checkWoodBuild, appendWoodBuild } from "./model.mjs";
import {
  blank,
  check,
  latest,
  summary,
  fields,
  channels,
  statuses,
  sources,
  types,
  choices,
  details,
  funding,
  library,
  trail,
  prompts,
} from "./model.mjs";
const $ = (id) => document.getElementById(id),
  view = $("view"),
  params = new URLSearchParams(location.search),
  resume = location.hash === "#resume",
  attaching = location.hash === "#attach-build",
  returning = resume || location.hash === "#returning",
  fromSystem = new URLSearchParams(location.search).get("from") === "system",
  systemHome = "https://system-candidate-production.up.railway.app/",
  woodTools = systemHome + "live/system-build-current.html?from=home",
  ownerKey = "stb.home1.v1",
  now = () => new Date().toISOString();
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const options = (a) => a.map((v) => "<option>" + esc(v) + "</option>").join("");
const input = (label, id, values, type = "text") =>
  "<label>" +
  esc(label) +
  (values
    ? '<select id="' + id + '">' + options(values) + "</select>"
    : '<input maxlength="1500" id="' + id + '" type="' + type + '">') +
  "</label>";
const val = (id) => $(id).value.trim(),
  tell = (x) => ($("message").textContent = x);
let example = params.get("example") === "1",
  key = ownerKey,
  context,
  record = blank(),
  saved = null,
  page = "home",
  help = false,
  dirty = false,
  blocked = false;
try {
  if (resume) {
    context = JSON.parse(sessionStorage.getItem("stb.woodReturn") || "null");
    sessionStorage.removeItem("stb.woodReturn");
  }
  if (returning && !example) {
    example = context ? context.example === true : localStorage.getItem(ownerKey) === null;
  }
  key = example ? "stb.sample.home1" : ownerKey;
  saved = localStorage.getItem(key);
  if (saved) record = upgrade(JSON.parse(saved));
  if (example && returning) {
    const { returningExample } = await import("./example.mjs?v=home1");
    const next = await returningExample(saved ? record : null);
    if (next !== record) {
      if (localStorage.getItem(key) !== saved) throw Error("Example changed in another tab");
      const json = JSON.stringify(next);
      localStorage.setItem(key, json);
      saved = json;
      record = next;
    }
  } else if (example && !saved) {
    const { returningExample } = await import("./example.mjs?v=home1");
    record = await returningExample(null);
  }
} catch {
  blocked = true;
  tell(
    example ? "Home-1 could not be loaded. Reload to try again. Existing records were preserved." :
    "Browser storage is unavailable or invalid. Saving is disabled to protect existing data.",
  );
}
// The context never crosses origins. System receives only a fixed return route.
document.addEventListener("click", event => {
  const link = event.target.closest("a[data-wood]");
  if (!link) return;
  try {
    sessionStorage.setItem("stb.woodReturn", JSON.stringify({
      example, project: link.dataset.project, stage: link.dataset.stage,
      event: link.dataset.event, at: record.projects[link.dataset.project]?.at
    }));
  } catch {
    event.preventDefault();
    tell("This browser cannot retain the return location. Your record remains here.");
  }
});
if (fromSystem) {
  const close = document.querySelector(".close-home");
  if (close) close.href = systemHome;
}

function save(change, msg, section) {
  try {
    if (blocked || localStorage.getItem(key) !== saved)
      throw Error(
        "Storage unavailable or changed in another tab. Reload before editing.",
      );
    const next = structuredClone(record);
    change(next);
    const json = JSON.stringify(check(next));
    if (new Blob([JSON.stringify(next, null, 2)]).size > 5000000)
      throw Error("Local record limit reached. Export a copy.");
    localStorage.setItem(key, json);
    saved = json;
    record = next;
    dirty = false;
    render(section);
    tell(msg);
  } catch (e) {
    tell(e.message);
  }
}
window.addEventListener("beforeunload", (e) => {
  if (dirty || ($("cell").open && ($("entry")?.value || $("reference")?.value))) {
    e.preventDefault();
    e.returnValue = "";
  }
});
function showWorkspace() {
  $("landing").hidden = true;
  $("workspace").hidden = false;
  $("helper").hidden = false;
}
function go(to) {
  if (dirty && !confirm("Leave without saving the open form?")) return;
  showWorkspace();
  page = to;
  dirty = false;
  render();
  window.scrollTo(0, 0);
}
for (const p of ["home", "table", "lib"]) $(p).onclick = () => go(p);
function guide() {
  $("guide").hidden = !help;
  $("helper").textContent = (help ? "Hide" : "Show") + " STB Helper";
  $("helper").setAttribute("aria-pressed", String(help));
  const i = Number(view.querySelector("details[open]")?.dataset.index ?? -1);
  $("guide").textContent =
    "STB Helper · Local guidance — " +
    (page === "lib"
      ? "Use Critical fit for a measured alcove or Space utilization for a window seat. Check which measurements apply before saving an idea."
      : page === "table"
        ? "Choose a project and review its open questions. A supplier answer applies to a particular revision. Recheck it after a change."
        : prompts[i] ||
          "You can start with an idea alone. Review conflicts before reusing a measurement.");
}
$("helper").onclick = () => {
  help = !help;
  guide();
};
function group(i) {
  const [name, desc, keys] = fields[i];
  let body = "";
  if (keys.length)
    body =
      keys
        .map((k, j) => {
          const f = latest(record, k);
          return (
            '<div class="item"><div class="row"><div>' +
            esc(k) +
            '<br><small class="status-chip" data-status="' +
            esc(f?.status || "Unknown") +
            '">' +
            esc(f?.status || "Unknown") +
            "</small></div><button data-edit=\"" +
            j +
            '">' +
            (f ? "Review" : "Add") +
            "</button></div>" +
            (f
              ? "<span>" +
                esc(f.value) +
                "</span><br><small>" +
                esc(
                  [f.source, f.date || "Source date unknown", f.ref].join(
                    " · ",
                  ),
                ) +
                "</small>"
              : "") +
            "</div>"
          );
        })
        .join("") + '<div class="editor"></div>';
  if (i === 4)
    body =
      channels
        .map((c, j) => {
          const f = record.preferences.findLast((p) => p.channel === c);
          return (
            '<div class="item"><div class="row">' +
            c +
            '<button data-share="' +
            j +
            '">' +
            (f?.enabled ? "Revoke preference" : "Set preference") +
            "</button></div><small>" +
            (f?.enabled
              ? esc(
                  f.purpose +
                    " · " +
                    (f.until ? "Review by " + f.until : "No date set"),
                )
              : "Private") +
            "</small></div>"
          );
        })
        .join("") + '<div class="pref"></div>';
  if (i === 5)
    body +=
      "<h3>Project candidates</h3><p>Choose a type to record a possible project. A candidate stays off the working table until you activate it.</p>" +
      candidateList() +
      projectForm();
  return (
    '<details data-index="' +
    i +
    '"><summary>0' +
    (i + 1) +
    " &nbsp; " +
    name +
    "<small>" +
    desc +
    "</small></summary>" +
    body +
    "</details>"
  );
}
function edit(section, j) {
  const k = fields[section.dataset.index][2][j],
    hist = record.facts.filter((f) => f.key === k),
    box = section.querySelector(".editor");
  box.innerHTML =
    '<div class="panel"><h3>' +
    k +
    "</h3>" +
    input("Save this fact under", "destination", fields.flatMap(([, , keys]) => keys)) +
    hist
      .map(
        (f) =>
          "<p>" +
          esc([f.at, f.value, f.status, f.source, f.ref, f.date].join(" · ")) +
          "</p>",
      )
      .join("") +
    '<div class="grid">' +
    input(
      "New value",
      "value",
      k === "Funding preference" ? ["", ...funding] : null,
    ) +
    input("Source", "source", sources) +
    input("Document type if applicable", "documentType") +
    input("Units if applicable", "units") +
    input("Room, opening or reference surface", "location") +
    input("Source date", "date", null, "date") +
    input("Document or evidence reference", "ref") +
    input("Status", "status", statuses) +
    '</div><p>Enter an extracted fact only. No document is uploaded or parsed. For unlisted formats choose Other authorized report and include the document type. Units stay with the value and location stays with the reference. Local statuses do not certify field verification. Owner checked requires a source date and reference. A new entry retains all earlier values.</p><button class="primary" id="saveFact">Save entry</button></div>';
  $("destination").value = k;
  $("destination").onchange = () => {
    const target = val("destination");
    if (dirty && !confirm("Switch fields and discard unsaved edits?")) {
      $("destination").value = k;
      return;
    }
    const i = fields.findIndex(([, , keys]) => keys.includes(target));
    dirty = false;
    render(i);
    edit(view.querySelector("details[open]"), fields[i][2].indexOf(target));
  };
  $("saveFact").onclick = () => {
    const f = {
      key: k,
      value: [val("value"), val("value") && val("units")].filter(Boolean).join(" "),
      source: val("source"),
      ref: [val("documentType"), val("ref"), val("location")].filter(Boolean).join(" · "),
      status: val("status"),
      date: val("date"),
      at: now(),
    };
    if (f.status === "Unknown" ? f.value : !f.value)
      return tell("Supply a value or choose Unknown and clear the value.");
    if (f.status === "Owner checked" && (!val("ref") || !f.date))
      return tell("Add a reference and date for your check.");
    if (f.status !== "Conflicting" && hist.at(-1)?.value && hist.at(-1).value !== f.value &&
        !confirm("This differs from the previous entry. Save both with status " + f.status +
          "? Cancel to select Conflicting or check the reference.")) return;
    save(
      (r) => r.facts.push(f),
      "Entry saved. Earlier values remain in Review.",
      section.dataset.index,
    );
  };
  box.scrollIntoView({ block: "center" });
  $("value").focus();
}
function preference(section, j) {
  const channel = channels[j],
    prior = record.preferences.findLast((p) => p.channel === channel);
  const apply = (enabled, purpose = "", until = "") =>
    save(
      (r) =>
        r.preferences.push({ channel, enabled, purpose, until, at: now() }),
      "Preference recorded locally. Nothing was shared.",
      4,
    );
  if (prior?.enabled) return apply(false);
  const box = section.querySelector(".pref");
  box.innerHTML =
    "<h3>" +
    channel +
    "</h3>" +
    input("Intended recipient and purpose", "purpose") +
    input("Review date", "until", null, "date") +
    '<button id="setpref">Save preference only</button>';
  $("setpref").onclick = () =>
    val("purpose")
      ? apply(true, val("purpose"), val("until"))
      : tell("Enter a recipient and purpose.");
  $("purpose").focus();
}
function candidateList() {
  return record.projects
    .map(
      (p, i) =>
        '<div class="item"><div class="row"><strong>' +
        esc(p.name) +
        '</strong><button data-toggle="' +
        i +
        '">' +
        (p.active ? "Return to candidates" : "Activate project") +
        "</button></div><small>" +
        esc(p.type) +
        " · " +
        (p.active ? "On table" : "Candidate") +
        "</small>" +
        Object.entries(p.notes)
          .filter(([, v]) => v)
          .map(([k, v]) => "<div>" + esc(k) + " — " + esc(v) + "</div>")
          .join("") +
        "</div>",
    )
    .join("");
}
function projectForm() {
  return (
    '<div class="panel"><h3>New idea</h3>' +
    input("Project type", "type", ["Choose a type", ...types]) +
    input("Project name", "name") +
    '<div id="notes" class="grid"></div><button id="add" class="primary">Save candidate</button></div>'
  );
}
function review() {
  const s = summary(record),
    last = record.confirmations.at(-1);
  return (
    '<div class="panel"><h2>Review the baseline</h2><p>' +
    s.recorded +
    " of " +
    (s.unknown.length + s.recorded) +
    " fields recorded · " +
    s.conflicts.length +
    " conflicts · " +
    record.projects.length +
    " candidates including " +
    s.active +
    ' active</p><progress aria-label="Fields recorded" value="' +
    s.recorded +
    '" max="' +
    (s.unknown.length + s.recorded) +
    '"></progress><p>Recorded includes estimates and disputes. Coverage does not establish accuracy.</p><p>Conflicts — ' +
    (s.conflicts.join(", ") || "None flagged") +
    "</p><details><summary>Unknown fields</summary>" +
    s.unknown.join(", ") +
    "</details><p>Last snapshot — " +
    (last ? esc(last.at) : "None") +
    '</p><button id="confirm" class="primary">Record snapshot and view projects</button></div>'
  );
}
const link =
  '<a class="action" href="/#projects" data-library>Open project library</a>';
const archiveDate = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
});
function receipt(e, count) {
  const basis = e.basis ? "Design " + e.basis : "No design linked";
  const caution =
    e.stage !== 1 && e.basis && e.basis < count
      ? " · Earlier design — review before reuse"
      : "";
  return (
    "<article><small>" +
    '<time datetime="' + esc(e.at) + '" title="' + esc(e.at) + '">' +
    esc(archiveDate.format(new Date(e.at))) +
    "</time>" +
    " · " +
    esc(basis + caution) +
    "</small><p>" +
    esc(e.note) +
    "</p><small>" +
    esc(e.ref) +
    "</small>" +
    (e.woodBuild ? '<details><summary>Inspect saved woodworking version</summary><p>Historical evidence only. Check current availability, capability and price in Scan-to-Build before proceeding. No order or physical release.</p><pre style="white-space:pre-wrap;overflow-wrap:anywhere">' +
      esc(JSON.stringify(e.woodBuild, null, 2)) + '</pre></details>' : "") +
    "</article>"
  );
}
const sillRef = "Home-1 · dining room W-002 · sill study";
function sillStudy() {
  if (!example) return "";
  const facts = record.facts.filter(f => f.key === "Finished sill height" && f.ref === sillRef);
  const seat = facts.length && record.projects.some(p => p.notes["Reference or document"] === sillRef);
  return '<div class="panel"><h2>One sill, two uses</h2>' +
    '<p>Fictional owner notes only. Both projects read one reference. No verified geometry or link to the separate window exercise.</p>' +
    (!seat ? '<button data-study="start">Add a window seat idea and reported dining sill height · 30 in · 2026-04-18</button>' :
      (facts.length === 1 ? '<button data-study="amend">Record conflicting sill measurement · 31 in · 2026-05-02</button>' :
        '<p class="caution">Review both measurements before using either project design.</p>')) + '</div>';
}
function evidence(p) {
  if (!example || ![p.notes["Opening reference"], p.notes["Reference or document"]].includes(sillRef)) return "";
  return '<p>Referenced note · check before use</p>' + record.facts
    .filter(f => f.key === "Finished sill height" && f.ref === sillRef)
    .map(f => "<p>" + esc([f.ref, f.value, f.date, f.source, f.status].join(" · ")) + "</p>").join("");
}
const capabilities = [
  ["Videos, articles and project references", "archive + share options"],
  ["Task-specific tools and measurements", "design archive"],
  ["Work packages and independent vendor answers", "quote archive"],
  ["Funding choices and purchase terms", "decision archive"],
  ["Stores, vendors, fabrication and delivery", "service archive"],
];
const possibleRoutes = [
  ["⌂", "Stores / Lumberyards", "#15803d"],
  ["⚙", "Local fabrication", "#7045aa"],
  ["▣", "Vendors & fab", "#2551d8"],
  ["▶", "Delivery / Fulfillment", "#b91c1c"],
  ["☷", "Tiered service providers", "#c2410c"],
  ["✓", "Shared outcomes", "#3552c7"],
];
// Only the seeded demonstration has proposed routes. A note is never a vendor request.
function queue(channel) {
  if (!example) return [];
  const proposals = [
    [0, "Critical fit", "Yard · shelf stock", 2],
    [0, "Deck", "Yard · materials after inspection", 0],
    [1, "Critical fit", "Cell · verify pipe clearance", 1],
    [2, "Windows", "Window supplier · opening schedule", 2],
    [2, "Doors", "Finishing shop · compare finishes", 0],
    [2, "Siding", "Cladding supplier · profile match", 0],
    [3, "Critical fit", "Delivery · check stair access", 4],
    [5, "Windows", "Private review · no consent granted", 0],
  ];
  return proposals.flatMap(([route, type, label, stage]) => {
    if (route !== channel) return [];
    const project = record.projects.findIndex(p => p.active && p.type === type &&
      p.notes["Reference or document"] === "Home-1 example · " + type);
    const event = record.activity.findIndex(e => e.project === project && e.stage === stage &&
      e.ref.startsWith("Fictional owner · "));
    return event < 0 ? [] : [{ label, event }];
  });
}
function matrix() {
  const versions = new Map(), latestStage = new Map(), marked = new Set();
  record.activity.forEach(e => {
    if (e.stage === 1) versions.set(e.project, e.basis);
    latestStage.set(e.project, e.stage);
    marked.add(e.project + "-" + e.stage);
  });
  // Display order never changes the project indices used by saved evidence.
  const rows = record.projects.map((p, id) => ({ p, id }));
  if (example) {
    const order = ["Critical fit", "Windows", "Doors", "Siding", "Roofing", "Deck", "Patio"];
    const rank = ({ p }) => order.includes(p.type) ? order.indexOf(p.type) : order.length;
    rows.sort((a, b) => rank(a) - rank(b));
  }
  const lines = rows.filter(({ p }) => example || p.active).map(({ p, id }, i) => {
    const wood = library.includes(p.type);
    const title = wood ? "Woodwork" : p.type;
    const label = wood ? "Patented capture → fabrication cell" :
      p.type === "Windows" ? "Worked proof of the twin" : "";
    const selections = ["Funding", ...(choices[p.type] || [])]
      .filter(k => p.notes[k] && p.notes[k] !== sillRef)
      .map(k => "<br>" + esc(k + " · " + p.notes[k])).join("") + evidence(p);
    const cells = stages.map(([name], j) => {
      const current = latestStage.get(id) === j;
      const savedNote = marked.has(id + "-" + j);
      const marker = current
        ? `<span class="chip stage-current">${esc(p.name)}</span><span class="cell-live-dot"></span>`
        : savedNote ? '<span class="chip stage-done">✓</span>'
        : j === 0 && !latestStage.has(id) ? '<span class="cell-empty-hint">Start here →</span>' : "";
      return `<td class="cell${wood ? " wood" : ""}${current ? " active-stage" : ""}">
        <button class="grid-cell" data-project="${id}" data-stage="${j}"
          aria-label="${esc(p.name)} · ${name}${current ? " · Latest note" : savedNote ? " · Saved note" : ""}">${marker}</button></td>`;
    }).join("");
    return `<tr><td class="rownum">${i + 1}</td>
      <td class="vname ${wood ? "anchor" : p.type === "Windows" ? "proof" : ""}">
        ${esc(title)}<span class="vsub">${label}</span>
        ${!example || !latestStage.has(id) ? esc(p.name) : ""}
        ${example ? "" : "<br>" + esc(p.notes["Open questions"])}${selections}
        ${wood && !example ? "<br>" + link : ""}</td>
      ${p.active ? cells : `<td colspan="5">Candidate <button data-toggle="${id}">Activate</button></td>`}</tr>`;
  }).join("");
  const log = record.activity.map((e, index) =>
    `<div class="item"><button class="archive-link" data-event="${index}">
      <span class="stage-tag">${stages[e.stage][0]}</span>${esc(record.projects[e.project].name)}</button>
      ${receipt(e, versions.get(e.project) || 0)}</div>`
  ).reverse().join("");
  return `<div class="work">
    <div class="projects">
      <div class="page-eyebrow">The orchestration layer that reduces information arbitrage</div>
      <h1>Every vertical. Every action. <span class="accent">One governed record.</span>
        <a class="proof-layer-inline-link" data-wood rel="noreferrer" href="${woodTools}#projects">Start a wood project →</a></h1>
      <p class="lede">Each row is a home project. Each column is an action. Open a cell to work on that step, or choose a dated note in the archive to see what you decided and why. Your measurements and decisions stay with your home.</p>
      <div class="matrix-card">
        <div class="matrix-titlebar"><span class="home-ico">⌂</span><div><div class="t">Home Projects</div>
          <div class="addr">${esc(latest(record, "Property address")?.value || (example ? "128 Alcove Ln, Greensboro, NC" : "My home"))}</div></div>
          <span class="stats">${summary(record).active} active projects · ${versions.size} with designs · ${record.activity.length} owner notes</span></div>
        <div class="scroll matrix-scroll" tabindex="0" aria-label="Project activities, scroll sideways for more">
          <table class="matrix"><thead><tr><th class="spine" rowspan="2">Verticals</th><th class="cap"></th>
            ${capabilities.map(([cap, sub]) => `<th class="cap">${cap}<span class="plus">+ ${sub}</span></th>`).join("")}</tr>
            <tr><th class="actions-h">Actions</th>${stages.map(([name], j) =>
              `<th class="fn-h" scope="col">${j === 1 ? "Design / Configure" : name}</th>`).join("")}</tr></thead>
            <tbody>${lines}</tbody></table>
        </div>
        ${lines ? "" : "<p>Activate a saved candidate below or add a new idea to start a row.</p>"}
        <div class="matrix-caption">Markers show saved owner notes only. They do not indicate approval, purchase or completed work.</div>
        <div class="matrix-foot"><div class="legend">
          <span><i class="swatch anchor"></i>Woodwork</span><span><i class="swatch proof"></i>Windows</span>
          <span><i class="swatch warm"></i>Wood activity</span><span>✓ Saved note</span><span><i class="dot"></i>Latest note</span>
        </div><button id="new">+ New project</button></div>
      </div>
    </div>
    <div class="rail">
      <div class="panel">
        <div class="panel-h"><span class="t">Orchestration</span><span class="s">possible routes</span></div>
        <div class="funnel"><div class="f-title">${latestStage.size} projects with owner notes</div>
          Your home record stays private. Choose the recipient and review the work package before sharing. Nothing here sends a request or places an order.</div>
        <ul class="channel-list">${possibleRoutes.map(([icon, name, color], i) => {
          const count = queue(i).length;
          return `<li><button class="route-link" data-channel="${i}"><span class="ch-ico" style="color:${color}">${icon}</span><span class="ch-name">${name}</span><span class="ch-count">${count || "—"}</span></button></li>`;
        }).join("")}</ul><div id="queue" aria-live="polite"></div>
      </div>
      <div class="panel"><div class="panel-h"><span class="t">Record archive</span><span class="s">dated owner notes</span></div>
        <div class="archive eventlog">${log || '<div class="empty-note">No notes recorded.</div>'}</div>
        <div class="matrix-caption">Open a note to inspect its project, stage and source.
          ${fromSystem ? '<br><a data-wood rel="noreferrer" href="' + systemHome + 'live/system-build-current.html?from=home&restore-saved=1#projects">Earlier saved wood projects (System)</a>' : ''}
        </div>
      </div>
    </div></div>
    <small>Idea precedes ${trail.join(" → ")}</small>${sillStudy()}<div class="panel"><h2>All ideas</h2>${candidateList()}</div>`;
}
const windowSessions = new Map();
function openCell(project, stage, selected) {
  const p = record.projects[project],
    box = $("cell");
  const [name, reference, hint] = stages[stage];
  const revisions = designs(record, project);
  const prior = record.activity.filter(
    (e) => e !== selected && e.project === project && e.stage === stage,
  );
  const promptsByStage = [
    ["Source date", "Observation", "Reason to keep"],
    ["Measurement and source", "Scope", "Unresolved conflict"],
    ["Recipient", "Package version", "Answer or refusal", "Terms and exclusions"],
    ["Offer reference", "Owner decision", "Receipt reference"],
    ["Recipient", "Milestone or delivery", "Inspection", "Warranty and outcome"]
  ][stage];
  const stageDetail = [
  "Saved articles, videos, references and owner observations. Why they were retained.",
  "Source measurements, reports, scope, design versions and unresolved conflicts.",
  "Which revision was shared, selected recipient, returned answers, terms and refusals.",
  "Owner decision, associated offer and receipt. No live payment or financing claim.",
  "Recipient, declared handoff, milestones, delivery, inspection, warranty and preserved outcome."
][stage] || "";
box.innerHTML =
    '<div class="row"><p class="tag">HOME-1 · ' +
    esc(p.type) +
    '</p><button id="dismiss">Close</button></div>' +
    '<h2 id="cell-title">' +
    esc(p.name) +
    " / " +
    name +
    "</h2>" +
    (stageDetail ? '<p class="stage-context">' + esc(stageDetail) + '</p>' : '') +
    (selected ? '<section class="selected-note"><h3>Saved owner note</h3>' +
      receipt(selected, revisions.length) + '</section>' : "") +
    evidence(p) +
    (library.includes(p.type) ? `<a data-wood rel="noreferrer" data-project="${project}" data-stage="${stage}" data-event="${record.activity.indexOf(selected)}" href="${woodTools}#projects">Open the wood project tool · enter dimensions separately →</a>` : "") +
    "<p>" + esc([p.notes["Required measurements"], p.notes["Open questions"]].filter(Boolean).join(" · ")) + "</p>" +
    (help ? "<aside>STB Helper · " + esc(hint) + "</aside>" : "") +
    "<p>Use fictional notes only. Anyone using this browser profile can read them. Saving a note grants no approval and places no order.</p>" +
    (stage === 1
      ? "<p>Next design note · " + (revisions.length + 1) + "</p>"
      : '<label>Design basis<select id="basis"><option value="0">No linked design</option>' +
        revisions
          .map(
            (e, i) =>
              '<option value="' +
              (i + 1) +
              '">Design ' +
              (i + 1) +
              " · " +
              esc(e.note.slice(0, 70)) +
              "</option>",
          )
          .join("") +
        "</select></label>") +
    input(reference, "reference") +
    promptsByStage.map((label, i) => input(label, "detail-" + i)).join("") +
    '<label>Owner note<textarea id="entry" maxlength="1500"></textarea></label><button id="append" class="primary">Add to record</button><p id="error" role="status"></p>' +
    (selected ? "<h3>Other entries in this stage</h3>" : "<h3>Previous entries</h3>") +
    (prior
      .reverse()
      .map((e) => receipt(e, revisions.length))
      .join("") || "None yet.");
  function detailsText() {
    return promptsByStage.flatMap((label, i) => {
      const v = val("detail-" + i);
      return v ? [label + " · " + v] : [];
    });
  }
  function discard() {
    return (
      !(val("entry") || val("reference") || detailsText().length) ||
      confirm("Discard the unsaved note?")
    );
  }
  box.oncancel = (e) => {
    if (!discard()) e.preventDefault();
  };
  $("dismiss").onclick = () => {
    if (discard()) box.close();
  };
  $("append").onclick = () => {
    const note = [val("entry"), ...detailsText()].filter(Boolean).join("\n");
    if (note.length > 1500) {
      $("error").textContent = "Keep the note and its details within 1,500 characters.";
      return;
    }
    if (!note) {
      $("error").textContent = "Enter an owner note first.";
      return;
    }
    const event = {
      at: now(),
      project,
      stage,
      note,
      ref: val("reference"),
      basis: stage === 1 ? revisions.length + 1 : Number(val("basis")),
    };
    const before = record;
    save((r) => r.activity.push(event), "Owner note saved locally.");
    if (before !== record) box.close();
    else $("error").textContent = $("message").textContent;
  };
  if (example && record.projects.findIndex(row => row.type === "Windows") === project && p.type === "Windows" && [1, 2].includes(stage)) {
    const pilot = document.createElement("section");
    pilot.id = "window-pilot";
    pilot.textContent = "Loading the local window exercise…";
    (box.querySelector(".selected-note") || $("cell-title")).after(pilot);
    if (!windowSessions.has(project)) windowSessions.set(project, {});
    import("./window-pilot.mjs")
      .then(({ mount }) => mount(pilot, windowSessions.get(project), p.notes, help))
      .catch(() => {
        pilot.textContent = "Window example unavailable. Owner notes remain available.";
      });
  }
  box.showModal();
  box.scrollTop = 0;
  $("dismiss").focus();
}
function catalogue() {
  return (
    '<div class="panel"><h2>Scan-to-Build</h2><p>Choose a project to add an idea to this home. The separate woodworking demonstration and component tool do not receive this record.</p>' +
    library
      .map(
        (x, i) =>
          '<div class="item row"><div><strong>' +
          x +
          "</strong><br><small>" +
          [
            "Board cuts and spots",
            "Alcove shelving",
            "Window seat",
            "Picnic table",
            "Sheet project",
          ][i] +
          '</small></div><button data-pick="' +
          i +
          '">Add idea</button></div>',
      )
      .join("") +
    '<small>Library order from System d2686cd0. Adding an idea starts a local project only.</small></div>'
  );
}
function showOverview() {
  const slot = $("owner-overview");
  if (slot.childNodes.length) return;
  slot.textContent = "Loading overview…";
  // Share static narration only. The owner's intake uses its own forms and storage.
  import("./example.mjs?v=home1").then(async ({ intakeSource, walkthrough }) => {
    const source = await intakeSource();
    slot.replaceChildren(...source.querySelectorAll("img.overview, .tour-controls, .story"));
    walkthrough(slot, $("sample"), $("table"));
  }).catch(() => { slot.textContent = "Overview image unavailable."; });
}
function render(section) {
  if (!blocked) tell("");
  if (example) {
    $("sample").innerHTML =
      '<a class="action" href="04-home/example.html' + (fromSystem ? '?from=system' : '') +
      '">← Back to intake</a> <a class="close-home" href="' +
      (fromSystem ? systemHome : 'index.html') + '">× Close</a>';
    document.querySelector("#workspace > .tag").textContent =
      "HOME-1 · FICTIONAL EXAMPLE · 128 ALCOVE LN";
    $("import").hidden = true;
    $("export").textContent = "Export example";
  }
  $("sample").querySelector(".record-name")?.remove();
  if (page === "table") {
    const name = document.createElement("span");
    name.className = "record-name";
    name.textContent = "Home as a Twin · " + (example ? "Fictional Home-1" : "Working record");
    $("sample").append(name);
  }
  $("workspace").classList.toggle("matrix-page", page === "table");
  $("export").title = "Full exports contain private information. Store your copy securely outside repositories.";
  $("why").hidden = page !== "home";
  $("intro").hidden = example || page !== "home";
  if (!example && page === "home" && $("landing").hidden) showOverview();
  document.querySelector(".sources").hidden = page !== "home";
  if (!example) $("start").textContent = page === "table" ? "← Back to intake" :
    saved ? "Continue my home record" : "Start my home record";
  $("title").textContent = {
    home: saved ? "My home record" : "One home record, many projects",
    table: "My projects",
    lib: "Project library",
  }[page];
  for (const id of ["home", "table", "lib"])
    $(id).setAttribute("aria-pressed", String($("landing").hidden && id === page));
  view.innerHTML =
    page === "table"
      ? matrix()
      : page === "lib"
        ? catalogue()
        : fields.map((_, i) => group(i)).join("") + review();
  if (page === "home") {
    $("type").onchange = () => {
      $("notes").innerHTML = [...details, ...(choices[val("type")] || [])]
        .map((k, i) =>
          input(k, "n" + i, k === "Funding" ? ["", ...funding] : null),
        )
        .join("");
    };
    $("add").onclick = () => {
      const type = val("type"),
        name = val("name");
      if (!types.includes(type) || !name)
        return tell("Choose a project type and enter a name.");
      const notes = Object.fromEntries(
        [...details, ...(choices[type] || [])].map((k, i) => [k, val("n" + i)]),
      );
      save(
        (r) => r.projects.push({ name, type, notes, active: false, at: now() }),
        "Candidate saved.",
        5,
      );
    };
    $("confirm").onclick = () => {
      if (dirty)
        return tell("Save the open changes before recording a snapshot.");
      save(
        (r) =>
          r.confirmations.push({
            at: now(),
            facts: r.facts.length,
            preferences: r.preferences.length,
            projects: r.projects.length,
            active: r.projects.flatMap((p, i) => (p.active ? [i] : [])),
          }),
        "Snapshot saved.",
      );
      if (!$("message").textContent.startsWith("Snapshot")) return;
      go("table");
    };
    if (section != null)
      view.querySelector('[data-index="' + section + '"]').open = true;
  }
  guide();
}
view.oninput = (event) => {
  if (event.target.id !== "destination") dirty = true;
};
view.addEventListener(
  "click",
  (e) => {
    if (e.target.closest("summary") && dirty) {
      e.preventDefault();
      tell(
        "Save your edits before changing sections, or select My home to discard.",
      );
    }
  },
  true,
);
view.addEventListener(
  "toggle",
  (e) => {
    if (e.target.open)
      for (const d of view.querySelectorAll("details[open]"))
        if (d !== e.target) d.open = false;
    guide();
  },
  true,
);
view.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || ["saveFact", "add", "setpref", "confirm"].includes(b.id)) return;
  if (dirty && !confirm("Discard unsaved form changes?")) return;
  const d = b.dataset;
  if (dirty) {
    const i = b.closest("details")?.dataset.index;
    dirty = false;
    render(i);
  }
  const section = view.querySelector("details[open]");
  if (d.study) return save((r) => {
    const amend = d.study === "amend";
    if (!amend) {
      const windows = r.projects.find(p => p.type === "Windows");
      if (latest(r, "Finished sill height")?.value &&
          !confirm("Keep the earlier sill entry and flag the new sample for review?")) throw Error("Sill example cancelled.");
      if (windows.notes["Opening reference"]) throw Error("Existing opening reference retained.");
      windows.notes["Opening reference"] = sillRef;
      const notes = Object.fromEntries(details.map(k => [k, ""]));
      notes["Reference or document"] = sillRef;
      notes["Open questions"] = "Check finished sill clearance.";
      r.projects.push({ type: "Space utilization", name: "Dining window seat", notes, active: false, at: now() });
    }
    r.facts.push({ key: "Finished sill height", ref: sillRef, source: "Owner entry",
      value: amend ? "31 in" : "30 in", date: amend ? "2026-05-02" : "2026-04-18",
      status: amend || latest(r, "Finished sill height")?.value ? "Conflicting" : "Reported", at: now() });
  }, "Review the shared sill reference in both rows.");
  if (d.channel != null) {
    const index = Number(d.channel);
    const items = queue(index);
    $("queue").innerHTML = `<div class="matrix-caption"><h3>${possibleRoutes[index][1]}</h3>
      ${items.length ? "Fictional planning only. Nothing sent." : "No recorded packages for this route."}
      ${items.map(item => `<button class="queue-item" data-event="${item.event}">${item.label}</button>`).join("")}</div>`;
    return;
  }
  if (d.event != null) {
    const entry = record.activity[Number(d.event)];
    return openCell(entry.project, entry.stage, entry);
  }
  if (d.stage != null) return openCell(Number(d.project), Number(d.stage));
  if (d.edit != null) return edit(section, Number(d.edit));
  if (d.share != null) return preference(section, Number(d.share));
  if (d.toggle != null)
    return save(
      (r) => {
        const p = r.projects[d.toggle];
        p.active = !p.active;
      },
      "Project table updated.",
      5,
    );
  if (d.pick != null || b.id === "new") {
    page = "home";
    dirty = false;
    render(5);
    if (d.pick != null) {
      $("type").value = library[d.pick];
      $("type").onchange();
    }
    $("name").focus();
  }
});
$("export").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(record, null, 2)], { type: "application/json" }),
  );
  a.download = example ? "Home-1-example.json" : "Home-1.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$("import").onclick = () => $("upload").click();
$("upload").onchange = async () => {
  if (example) return;
  const file = $("upload").files[0];
  if (!file) return;
  try {
    if (file.size > 5000000) throw Error("Record exceeds 5 MB.");
    const copy = upgrade(JSON.parse(await file.text()));
    if (
      confirm(
        "Replace the local record and unsaved changes with " +
          copy.facts.length +
          " entries and " +
          copy.projects.length +
          " projects? Export first to keep your current copy.",
      )
    )
      save(
        (r) => Object.assign(r, copy),
        "Imported local record. Source claims were not independently checked.",
      );
  } catch (e) {
    tell("Import rejected. " + e.message);
  }
  $("upload").value = "";
};
document.addEventListener("click", event => {
  if (!event.target.closest("[data-library]")) return;
  event.preventDefault();
  go("lib");
});
const routes = {
  public: ["Parcel ID", "Assessor"],
  document: ["Inspection history", "Inspection"],
  measure: ["Room dimensions", "Owner entry"],
  shelf: ["Alcove geometry", "Owner entry"],
  idea: ["What would you change?", "Owner entry"],
};
function begin(route) {
  if (!Object.hasOwn(routes, route)) return;
  if (dirty && !confirm("Discard unsaved changes?")) return;
  dirty = false;
  page = "home";
  showWorkspace();
  const [key, source] = routes[route];
  const i = fields.findIndex(([, , keys]) => keys.includes(key));
  render(i);
  edit(view.querySelector("details[open]"), fields[i][2].indexOf(key));
  $("source").value = source;
  if (route === "document") $("documentType").focus();
  if (route === "shelf" || route === "idea") {
    const notice = document.createElement("p");
    notice.className = "caution";
    notice.textContent = "Use fictional data only. This browser profile stores your entries unencrypted. Save a secure backup before clearing site data.";
    $("value").closest(".panel").querySelector("h3").after(notice);
  }
  if (route === "shelf") {
    $("status").value = "Estimated";
    $("value").placeholder = "Enter the proposed top shelf height";
    $("ref").placeholder = "Your downloaded package or project notes";
    $("value").closest(".panel").querySelector("h3").after(
      "Enter your proposed height manually. Check the actual opening separately before relying on it."
    );
  }
  $("value").closest(".panel").scrollIntoView({ block: "start" });
}
$("start").onclick = () => {
  if (page !== "home") {
    $("owner-overview").classList.toggle("from-matrix", page === "table");
    return go("home");
  }
  const sources = document.querySelector(".sources");
  sources.querySelector("a").focus();
  sources.scrollIntoView();
};
document.querySelector(".sources").onclick = event => {
  const a = event.target.closest("a");
  if (a) {
    event.preventDefault();
    begin(a.hash.slice(1));
  }
};
{
  if (example || location.hash || blocked) showWorkspace();
  else {
    $("landing").hidden = false;
    $("helper").hidden = true;
    $("resume").hidden = !saved;
    if (saved) {
      $("returning").href = "index.html#table";
      $("returning").querySelector("span").textContent = "My projects →";
    }
  }
  $("resume").querySelector("a").onclick = event => {
    event.preventDefault();
    go("home");
  };
  if ((example && location.hash !== "#new") || location.hash === "#table" ||
      returning) page = "table";
  if (location.hash === "#projects") page = "lib";
  render(example && location.hash === "#new" ? 5 : undefined);
  if (example && location.hash === "#new") $("name").focus();

  begin(location.hash.slice(1));
  $("loading").remove();
  document.querySelector("header").hidden = false;
  if (returning) window.scrollTo(0, 0);
  if (resume && context?.project != null && record.projects[context.project]?.at === context.at &&
      record.projects[context.project]?.active && stages[context.stage]) {
    const item = record.activity[context.event];
    openCell(Number(context.project), Number(context.stage),
      item?.project === Number(context.project) && item.stage === Number(context.stage) ? item : undefined);
  }
}

// A new tab receives only an owner-selected build. Do not seed or replace the home.
if (attaching && !example) {
  const opener = window.opener;
  const origin = new URL(systemHome).origin;
  const box = $("cell");
  box.innerHTML = '<div class="row"><h2 id="cell-title">Save a woodworking version</h2><button id="cancel-build">Cancel</button></div><p id="build-preview" role="status">Waiting for the selected Scan-to-Build version…</p><div id="build-choice"></div>';
  box.showModal();
  const cancel = () => { box.close(); window.removeEventListener("message", receive); };
  $("cancel-build").onclick = cancel;
  box.oncancel = cancel;
  function receive(event) {
    if (event.origin !== origin || event.source !== opener || event.data?.type !== "STB_HOME_BUILD") return;
    window.removeEventListener("message", receive);
    window.opener = null;
    try {
      const build = structuredClone(checkWoodBuild(event.data.build));
      const type = woodBuildTypes[build.tile];
      const name = build.tile === "registered-components" ? "Registered component work" : type;
      $("build-preview").textContent = type + " · " + build.revision.definitionRevisionId +
        (build.answer ? " · Store response retained as history" : " · No current Store response") +
        ". Your private local record, separate from fictional Home-1. Use fictional inputs in this demo. Saving is not a purchase or an instruction to a machine.";
      $("build-choice").innerHTML = '<label>Attach to<select id="build-target"><option value="new">New home project</option>' +
        record.projects.flatMap((p,i) => p.type === type ? ['<option value="' + i + '">' + esc(p.name) + '</option>'] : []).join("") +
        '</select></label><label>New project name<input id="build-name" maxlength="1500" value="' + esc(name) +
        '"></label><details><summary>Inspect exactly what will be saved</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">' +
        esc(JSON.stringify(build,null,2)) + '</pre></details><button class="primary" id="save-build">Save version to my home record</button><p id="build-error" role="status"></p>';
      $("build-target").onchange = () => $("build-name").disabled = $("build-target").value !== "new";
      $("save-build").onclick = () => {
        const target = $("build-target").value === "new" ? null : Number($("build-target").value);
        const title = $("build-name").value.trim();
        if (target === null && !title) { $("build-error").textContent = "Enter a project name."; return; }
        const before = record;
        let project;
        page = "table";
        save(r => { project = appendWoodBuild(r,build,target,title,now()); }, "Woodworking version saved in your private home record.");
        if (record === before) { $("build-error").textContent = $("message").textContent; return; }
        box.close();
        history.replaceState(null,"","#table");
        openCell(project,1,record.activity.at(-1));
      };
    } catch (e) { $("build-preview").textContent = e.message; }
  }
  if (opener && !blocked) {
    window.addEventListener("message", receive);
    opener.postMessage({type:"STB_HOME_BUILD_READY"}, origin);
  } else $("build-preview").textContent = "No valid source tab or writable record. Return to Scan-to-Build and choose Save this version again.";
}
