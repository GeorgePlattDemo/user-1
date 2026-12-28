import {
  blank,
  check,
  latest,
  channels,
  choices,
  details,
  prompts,
} from "./model.mjs";
const key = "stb.sample.home1",
  all = (s) => [...document.querySelectorAll(s)],
  one = (s) => document.querySelector(s),
  now = () => new Date().toISOString();
const projects = ["Critical fit", "Windows", "Deck", "Patio"];
const card = (type) => one(`[data-type="${type}"]`);
const projectOf = (el) => record.projects.find(
  (p) => p.type === el.closest(".proj").dataset.type,
);
let stored, record;
function add(
  r,
  key,
  value,
  source = "Owner entry",
  ref = "Home-1 example",
  status = "Reported",
  date = "",
) {
  r.facts.push({
    key,
    value,
    source,
    ref,
    date,
    status: value ? status : "Unknown",
    at: now(),
  });
}
function start(root) {
  const r = blank();
  for (const [
    key,
    value,
    source = "Assessor",
    ref = "Example assessor · 04/2026",
  ] of [
    ["Property address", "128 Alcove Ln, Greensboro, NC 27405"],
    ["Role or delegation", "User-1 · example owner", "Owner entry", "Home-1"],
    ["Parcel ID", "7868-43-2291"],
    ["County and jurisdiction", "Guilford County · Greensboro"],
    ["Year built", "1974"],
    ["Heated area (sq ft)", "1860"],
    ["Lot size (acres)", "0.31"],
    ["Bedrooms", "3"],
    ["Bathrooms", "2"],
    ["Last sale date", "Jun 2021", "Deed", "Example deed"],
    ["Last sale price (USD)", "284000", "Deed", "Example deed"],
    [
      "Roof permit",
      "Re-shingle · 2016",
      "Permit office",
      "Example Greensboro permits",
    ],
    [
      "Heating and cooling permit",
      "Replaced · 2019",
      "Permit office",
      "Example Greensboro permits",
    ],
    [
      "Other permits",
      "No deck permit shown since 1974",
      "Permit office",
      "Example permit history",
    ],
    [
      "Trim and obstructions",
      "Radiator pipe · lower-left rear corner",
      "Owner entry",
      "Example alcove",
    ],
    [
      "Drainage and surface limits",
      "30% cap · 18% used",
      "Other authorized report",
      "Example watershed record",
    ],
    [
      "Survey and easements",
      "10-ft drainage setback, north line",
      "Survey",
      "Example site data",
    ],
  ])
    add(r, key, value, source, ref);
  projects.forEach((type, i) => {
    const el = root.querySelector(`[data-type="${type}"]`);
    const notes = Object.fromEntries(
      [...details, ...choices[type]].map((k) => [k, ""]),
    );
    notes["Why this candidate?"] = el
      .querySelector(".why")
      .textContent.split(": ")
      .slice(1)
      .join(": ");
    notes["Open questions"] = el.querySelector(".finding div").textContent;
    notes["Required measurements"] = [
      "Interior capture",
      "Opening dimensions",
      "Span and joists",
      "Footprint and setback",
    ][i];
    notes["Reference or document"] = "Home-1 example · " + type;
    r.projects.push({
      type,
      notes,
      active: false,
      at: now(),
      name: el.querySelector(".pname").textContent,
    });
  });
  return check(r);
}
// Share the original illustration and read the four project descriptions from one source.
export async function intakeSource() {
  const response = await fetch(new URL("./example.html?v=home1", import.meta.url));
  if (!response.ok) throw Error("Example intake unavailable");
  return new DOMParser().parseFromString(await response.text(), "text/html");
}
export async function returningExample(previous) {
  if (previous?.projects.some(p => p.type === "Roofing" &&
      p.notes["Reference or document"] === "Home-1 example · Roofing")) return previous;
  let r = previous ? structuredClone(previous) : null;
  if (!r) {
    const source = await intakeSource();
    r = start(source);
  }
  const entries = [];
  function note(project, day, stage, text, ref) {
    const at = "2026-12-" + day + "T15:00:00.000Z";
    entries.push({ project, at, stage, note: text, ref: "Fictional owner · " + ref,
      basis: stage === 1 ? 1 : 0 });
  }
  const original = type => r.projects.findIndex(p => p.type === type &&
    p.notes["Reference or document"] === "Home-1 example · " + type);
  for (const type of projects) {
    const id = original(type);
    if (id < 0) throw Error("Original Home-1 project unavailable");
    r.projects[id].active = true;
  }
  function plan(type, name, question) {
    const notes = Object.fromEntries(details.map(key => [key, ""]));
    notes["Open questions"] = question;
    notes["Reference or document"] = "Home-1 example · " + type;
    return r.projects.push({ type, name, notes, active: true, at: "2026-12-01T12:00:00.000Z" }) - 1;
  }
  const door = plan("Doors", "Pre-hung door refinish", "Will the new finish suit the louvered door?");
  const siding = plan("Siding", "Siding repair", "Can the existing profile be matched?");
  const roof = plan("Roofing", "Roof maintenance", "What does the old permit actually cover?");
  note(original("Critical fit"), "09", 0, "Compare fixed and adjustable shelves before laying out the alcove.", "Shelf ideas");
  note(roof, 10, 0, "Look for the warranty that goes with the 2016 re-shingle permit.", "Roof file");
  note(siding, 11, 0, "Photograph the damaged panel and record its profile before comparing replacements.", "West wall");
  note(door, 12, 0, "Compare spray and brush finishes for the louvers.", "Door finish study");
  note(original("Patio"), 13, 1, "Sketch the footprint outside the north easement. Check the survey first.", "Site sketch");
  note(original("Deck"), 14, 0, "Ask a professional to inspect the ledger and flashing. Permit history is incomplete.", "Deck checklist");
  note(original("Windows"), 15, 0, "Compare insert and full-frame approaches. Keep the trim span separate from the opening.", "Opening study");
  note(original("Critical fit"), 16, 1, "Leave room for the radiator pipe at the lower left. Verify clearance before sizing shelves.", "Alcove sketch");
  note(original("Windows"), 16, 1, "Mark the dining room opening on the sketch. Verify the sill height on site.", "Window sketch");
  note(original("Windows"), 17, 2, "Ask whether removal and trim are included. No quote received.", "Questions for installers");
  note(original("Critical fit"), 18, 2, "Ask the yard to list cutting and material separately.", "Yard questions");
  note(original("Critical fit"), 19, 3, "Check the wood species and quantities before deciding whether to buy.", "Purchase checklist");
  note(original("Critical fit"), 20, 4, "Measure the stair turn before choosing pickup or delivery.", "Access checklist");
  // Keep prior design numbers and every existing reference intact.
  r.activity.unshift(...entries.filter(e => e.stage !== 1 ||
    !r.activity.some(old => old.project === e.project && old.stage === 1)));
  return check(r);
}
function persist() {
  if (localStorage.getItem(key) !== stored)
    throw Error("Example changed elsewhere. Reload before continuing.");
  const json = JSON.stringify(check(record));
  localStorage.setItem(key, json);
  stored = json;
  one("#feedback").textContent =
    "Saved in Home-1 example only · No sharing or live connections.";
}
function stop(e) {
  one(".ribbon").inert = false;
  one("#feedback").textContent =
    "Unable to save. Reload the example. " + e.message;
  document.querySelector("#intake-overlay").inert = true;
  window.scrollTo(0, 0);
}
function run(fn) {
  try {
    fn();
  } catch (e) {
    stop(e);
  }
}
const samples = {
  roof: ["Roof area and pitch", "≈ 24.5 squares · 6:12 pitch", "EagleView report"],
  facade: ["Window openings", "14 openings · individual sizes unknown", "Hover report"],
  interior: ["Alcove geometry", "Living room alcove · width 45.5 in", "Scan-to-Build capture"],
};
const sampleDate = "2026-04-18";
function paint() {
  const active = record.projects.filter((p) => p.active).length;
  one("#eventStat").textContent =
    active +
    " active · " +
    (record.projects.length - active) +
    " candidates · Home-1";
  let count = 0;
  for (const type of projects) {
    const badge = card(type).querySelector(".stage");
    badge.textContent = projectOf(badge).active ? "Active" : "Candidate";
  }
  all("[data-report]").forEach((btn) => {
    const id = btn.dataset.report;
    const [key, value, source] = samples[id];
    const ref = "Home-1 sample · " + id;
    btn.closest(".portal").querySelector(".sample-detail").textContent =
      [value, sampleDate, ref, "Estimated"].join(" · ");
    const f = record.facts.findLast((item) => item.key === key && item.source === source &&
      [ref, "Simulated Home-1 report"].includes(item.ref) && item.value);
    if (!f) return;
    count++;
    btn.disabled = true;
    btn.classList.add("linked");
    btn.textContent = "✓ Sample added";
    const box = one("#f-" + id);
    box.querySelector(".val").textContent = [f.value, f.ref, f.date || "Date unknown", f.status].join(" · ");
    box.querySelector(".val").classList.remove("empty");
    box.querySelector(".tag").textContent = "Illustrative report";
    box.classList.replace("connect", "auto");
    if (id === "roof") return;
    const badge = card(id === "facade" ? "Windows" : "Critical fit").querySelector(".cval");
    badge.textContent = "Sample recorded · " + (latest(record, key) !== f
      ? "review later entries in My home"
      : id === "facade" ? "verify individual sizes" : "verify width, depth and height");
  });
  // Review models seven points per sample. The residual point is outside these three samples.
  const recorded = 46 + count * 7;
  one(".progress .a").style.width = recorded + "%";
  one(".progress .c").style.width = 68 - recorded + "%";
  one("#mix").textContent = "Illustrative source mix · " + recorded + "% in record · " +
    (68 - recorded) + "% connectable · 32% owner-entered";
  one("#pct").textContent = count + " of 3 samples recorded · Illustrative allocation only · " +
    (46 + count * 7) + "% example sources · " + (3 - count) * 7 +
    "% available samples · 1% other connectable · 32% owner input. Coverage does not establish accuracy.";
  all(".perm").forEach((btn, i) => {
    const on =
      record.preferences.findLast((p) => p.channel === channels[i])?.enabled ||
      false;
    btn.classList.toggle("on", on);
    btn.setAttribute("aria-pressed", String(on));
  });
}
// A single reading order for scrolling and slide controls. No record writes on navigation.
export function walkthrough(root, intake, recordButton) {
  const bar = root.querySelector(".tour-controls");
  const picker = bar.querySelector("select");
  const back = bar.querySelector("[data-prev]");
  const next = bar.querySelector("[data-next]");
  const frames = [root.querySelector(".overview"), ...root.querySelectorAll(".story-slide"), intake,
    ...root.querySelectorAll(".segment, .proj[data-type]")];
  const start = frames.indexOf(intake);
  frames.forEach((frame, i) => {
    const name = i === 0 ? "Overview" : i === start ? "Source intake" :
      frame.querySelector("h2, .pname").textContent;
    picker.add(new Option((i + 1) + " / " + frames.length + " · " + name, i));
  });
  function sync() {
    if (!bar.getClientRects().length) return;
    const atEnd = Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight;
    const top = atEnd ? window.innerHeight : bar.offsetHeight + 22;
    const i = frames.findLastIndex(frame => frame.getClientRects().length &&
      frame.getBoundingClientRect().top <= top);
    picker.selectedIndex = Math.max(0, i);
    bar.style.setProperty("--progress", (picker.selectedIndex + 1) / frames.length * 100 + "%");
    back.disabled = i <= 0;
    next.disabled = i === frames.length - 1;
  }
  function visit(i) {
    const target = frames[i];
    if (!target) return;
    const section = target.closest("details");
    if (section) section.open = true;
    if (!i) window.scrollTo(0, 0);
    else target.scrollIntoView({ block: "start" });
    sync();
  }
  back.onclick = () => visit(picker.selectedIndex - 1);
  next.onclick = () => visit(picker.selectedIndex + 1);
  picker.onchange = () => visit(picker.selectedIndex);
  bar.querySelector("[data-record]").onclick = () => recordButton.click();
  bar.querySelector("[data-intake]").onclick = () => visit(start);
  window.addEventListener("scroll", sync, { passive: true });
  window.addEventListener("resize", sync);
  root.addEventListener("toggle", sync, true);
  sync();
}
if (one("#intake-overlay")) walkthrough(one("#intake-overlay"), one("#baseline"), one(".ribbon [data-open=table]"));

if (one("#intake-overlay")) run(() => {
  stored = localStorage.getItem(key);
  record = stored ? check(JSON.parse(stored)) : start(document);
  if (!stored) persist();
  all(".field input").forEach((el) => {
    const k = el.dataset.key;
    el.maxLength = 1500;
    el.setAttribute("aria-label", k);
    el.value = latest(record, k)?.value || "";
    el.onchange = () =>
      run(() => {
        add(record, k, el.value.trim());
        persist();
      });
  });
  all(".pick").forEach((el) => {
    const p = projectOf(el), id = record.projects.indexOf(p), k = el.dataset.choice;
    el.setAttribute("aria-label", p.name + " · " + k);
    if (p.notes[k]) el.value = p.notes[k];
    el.onchange = () =>
      run(() => {
        const value = el.selectedIndex ? el.value : "";
        if (p.active || record.activity.some((e) => e.project === id)) {
          const basis =
            record.activity.filter((e) => e.project === id && e.stage === 1)
              .length + 1;
          record.activity.push({
            at: now(),
            project: id,
            stage: 1,
            note:
              k +
              " changed from " +
              (p.notes[k] || "undecided") +
              " to " +
              (value || "undecided"),
            ref: "Example intake change",
            basis,
          });
        }
        p.notes[k] = value;
        persist();
      });
  });
  all("[data-report]").forEach(
    (btn) =>
      (btn.onclick = () =>
        run(() => {
          const id = btn.dataset.report;
          const [k, value] = samples[id];
          const prior = latest(record, k);
          const conflict = prior?.value && prior.value !== value;
          if (conflict && !confirm("Keep the earlier value and add this sample as conflicting?")) return;
          add(record, ...samples[id], "Home-1 sample · " + id, conflict ? "Conflicting" : "Estimated", sampleDate);
          persist();
          paint();
        })),
  );
  all(".perm").forEach(
    (btn, i) =>
      (btn.onclick = () =>
        run(() => {
          record.preferences.push({
            at: now(),
            channel: channels[i],
            enabled: !btn.classList.contains("on"),
            purpose: "Sample preference only",
            until: "",
          });
          persist();
          paint();
        })),
  );
  const fromSystem = new URLSearchParams(location.search).get("from") === "system";
  if (fromSystem) {
    one(".ribbon .close-home").href = "https://system-candidate-production.up.railway.app/";
    for (const a of all('a[href*="example=1"]')) {
      const url = new URL(a.href);
      url.searchParams.set("from", "system");
      a.href = url.href;
    }
  }
  all("[data-open]").forEach(
    (btn) =>
      (btn.onclick = (e) => {
        e.preventDefault();
        run(() => {
          persist();
          location.href = "../index.html?example=1" + (fromSystem ? "&from=system" : "") + "#" + btn.dataset.open;
        });
      }),
  );
  all("[data-topic]").forEach(
    (a) =>
      (a.onclick = (e) => {
        e.preventDefault();
        alert(projectOf(a).notes["Open questions"]);
      }),
  );
  all(".sec-head").forEach((el, i) => {
    const a = document.createElement("p");
    a.className = "advice";
    a.hidden = true;
    a.textContent = "STB Helper · " + prompts[i];
    el.after(a);
  });
  one("#help").onclick = () => {
    all(".advice").forEach((a) => (a.hidden = !a.hidden));
    one("#help").textContent = one(".advice").hidden
      ? "Show STB Helper"
      : "Hide STB Helper";
  };
  paint();
  for (const field of all(".pick")) field.disabled = false;
  one("#intake-overlay").inert = false;
  one(".ribbon").inert = false;
});
if (one("#intake-overlay")) window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
