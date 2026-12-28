import "./intake-live.mjs";
import { stages, designs, upgrade } from "./model.mjs";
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
  example = new URLSearchParams(location.search).get("example") === "1",
  key = example ? "stb.sample.home1" : "stb.home1.v1",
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
let record = blank(),
  saved = null,
  page = "home",
  help = false,
  dirty = false,
  blocked = false;
try {
  saved = localStorage.getItem(key);
  if (saved) record = upgrade(JSON.parse(saved));
  if (example && location.hash === "#returning") {
    const { returningExample } = await import("./example.mjs");
    const next = await returningExample(saved ? record : null);
    if (next !== record) {
      if (localStorage.getItem(key) !== saved) throw Error("Example changed in another tab");
      const json = JSON.stringify(next);
      localStorage.setItem(key, json);
      saved = json;
      record = next;
    }
  } else if (example && !saved) {
    location.replace("04-home/example.html");
    blocked = true;
  }
} catch {
  blocked = true;
  tell(
    example ? "Home-1 could not be loaded. Reload to try again. Existing records were preserved." :
    "Browser storage is unavailable or invalid. Saving is disabled to protect existing data.",
  );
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
  if (dirty || ($("cell").open && (val("entry") || val("reference")))) {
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
    "</small></article>"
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
function matrix() {
  const counts = new Map();
  for (const e of record.activity) {
    const k = e.project + "-" + e.stage;
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  const lines = record.projects
    .map((p, id) => {
      const selections = ["Funding", ...(choices[p.type] || [])]
        .filter(k => p.notes[k] && p.notes[k] !== sillRef)
        .map(k => "<br>" + esc(k + " · " + p.notes[k])).join("") + evidence(p);
      if (!p.active)
        return example
          ? "<tr><td><strong>" +
              esc(p.name) +
              "</strong><br><small>" +
              esc(library.includes(p.type) ? "Woodwork · " + p.type : p.type) +
              ' · Candidate</small>' + selections + '</td><td><button data-toggle="' +
              id +
              '">Activate</button></td><td>—</td><td>—</td><td>—</td><td>—</td></tr>'
          : "";
      const wood = library.includes(p.type);
      return (
        "<tr><td><strong>" +
        esc(p.name) +
        "</strong><br><small>" +
        esc(wood ? "Woodwork · " + p.type : p.type) +
        "</small><br>" +
        (example ? "" : esc(p.notes["Open questions"])) + selections +
        (wood && !example ? "<br>" + link : "") +
        "</td>" +
        stages
          .map(([name], j) => {
            const count = counts.get(id + "-" + j) || 0;
            return (
              '<td><button class="grid-cell ' +
              (count ? "filled" : "") +
              '" data-project="' +
              id +
              '" data-stage="' +
              j +
              '" aria-label="' +
              esc(p.name) +
              " · " +
              name +
              '">' +
              (count ? count + (count === 1 ? " entry" : " entries") : "Open") +
              "</button></td>"
            );
          })
          .join("") +
        "</tr>"
      );
    })
    .join("");
  const versions = new Map();
  record.activity.forEach((e) => {
    if (e.stage === 1) versions.set(e.project, e.basis);
  });
  const log = record.activity
    .map((e, index) => ({ e, index }))
    .reverse()
    .map(
      ({ e, index }) =>
        '<div class="item"><button class="archive-link" data-event="' + index + '">' +
        esc(record.projects[e.project].name) +
        " · " +
        stages[e.stage][0] +
        "</button>" +
        receipt(e, versions.get(e.project) || 0) +
        "</div>",
    )
    .join("");
  return (
    '<div class="work"><div class="panel"><div class="row"><h2>Project matrix</h2><button id="new">+ New project</button></div><p>' +
    summary(record).active +
    " active projects · " +
    record.activity.length +
    " activity entries · " +
    record.activity.filter((e) => e.stage === 1).length +
    " design notes · Owner notes only</p>" +
    '<div class="scroll" tabindex="0" aria-label="Project activities, scroll sideways for more"><table><thead><tr><th>Project / trade</th>' +
    stages
      .map(
        ([name], j) =>
          '<th scope="col">' +
          name +
          "<br><small>" +
          [
            "What do I know?",
            "What must fit?",
            "Who can supply it?",
            "What do I agree to?",
            "What was delivered?",
          ][j] +
          "</small></th>",
      )
      .join("") +
    "</tr></thead><tbody>" +
    lines +
    "</tbody></table></div>" +
    (!lines
      ? "<p>Activate a saved candidate below or add a new idea to start a row.</p>"
      : "") +
    "<p>Open a cell to inspect a stage or add a note. No approval, purchase or completion is implied.</p><small>Idea precedes " +
    trail.join(" → ") +
    "</small></div>" +
    '<div class="panel"><h2>Activity archive</h2><p>Select an entry to inspect its date, source and project.</p><div class="archive">' +
    (log || "No notes recorded.") +
    '</div></div></div>' + sillStudy() + '<div class="panel"><h2>All ideas</h2>' +
    candidateList() +
    "</div>"
  );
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
  box.innerHTML =
    '<div class="row"><p class="tag">HOME-1 · ' +
    esc(p.type) +
    '</p><button id="dismiss">Close</button></div>' +
    '<h2 id="cell-title">' +
    esc(p.name) +
    " / " +
    name +
    "</h2>" +
    (selected ? '<section class="selected-note"><h3>Saved owner note</h3>' +
      receipt(selected, revisions.length) + '</section>' : "") +
    evidence(p) +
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
    '<label>Owner note<textarea id="entry" maxlength="1500"></textarea></label><button id="append" class="primary">Add to record</button><p id="error" role="status"></p>' +
    (selected ? "<h3>Other entries in this stage</h3>" : "<h3>Previous entries</h3>") +
    (prior
      .reverse()
      .map((e) => receipt(e, revisions.length))
      .join("") || "None yet.");
  function discard() {
    return (
      !(val("entry") || val("reference")) ||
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
    if (!val("entry")) {
      $("error").textContent = "Enter an owner note first.";
      return;
    }
    const event = {
      at: now(),
      project,
      stage,
      note: val("entry"),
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
function render(section) {
  if (!blocked) tell("");
  if (example) {
    $("sample").innerHTML =
      '<a class="action" href="04-home/example.html">← Home record &amp; source intake</a> <a href="index.html">Leave example</a>';
    document.querySelector("#workspace > .tag").textContent =
      "HOME-1 · FICTIONAL EXAMPLE · 128 ALCOVE LN";
    $("import").hidden = true;
    $("export").textContent = "Export example";
  }
  $("workspace").classList.toggle("matrix-page", page === "table");
  $("export").title = "Full exports contain private information. Store your copy securely outside repositories.";
  $("why").hidden = page !== "home";
  $("intro").hidden = example || page !== "home";
  document.querySelector(".sources").hidden = page !== "home";
  if (!example) $("start").textContent = page === "table" ? "← Home record & source intake" :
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
  if (page !== "home") return go("home");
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
if (example || location.hash || blocked) showWorkspace();
else {
  $("helper").hidden = true;
  $("resume").hidden = !saved;
}
$("resume").querySelector("a").onclick = event => {
  event.preventDefault();
  go("home");
};
if (example && location.hash !== "#new") page = "table";
if (location.hash === "#projects") page = "lib";
render(example && location.hash === "#new" ? 5 : undefined);
if (example && location.hash === "#new") $("name").focus();

begin(location.hash.slice(1));
if (example && location.hash === "#returning") window.scrollTo(0, 0);
