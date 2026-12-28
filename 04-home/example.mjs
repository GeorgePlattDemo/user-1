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
function start() {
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
    const el = card(type);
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
    btn.closest(".portal").querySelector(".pwhat").textContent =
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
  // Keep the illustrated 46–67% range. Each report occupies seven points.
  one("#pct").textContent = count + " of 3 samples recorded · Illustrative allocation only · " +
    (46 + count * 7) + "% example sources · " + (3 - count) * 7 +
    "% available samples · 33% owner input. Coverage does not establish accuracy.";
  all(".perm").forEach((btn, i) => {
    const on =
      record.preferences.findLast((p) => p.channel === channels[i])?.enabled ||
      false;
    btn.classList.toggle("on", on);
    btn.setAttribute("aria-pressed", String(on));
  });
}
run(() => {
  stored = localStorage.getItem(key);
  record = stored ? check(JSON.parse(stored)) : start();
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
  all("[data-open]").forEach(
    (btn) =>
      (btn.onclick = (e) => {
        e.preventDefault();
        run(() => {
          persist();
          location.href = "../index.html?example=1#" + btn.dataset.open;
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
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});
