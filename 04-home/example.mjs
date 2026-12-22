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
const pickKeys = [
  "Funding",
  "Finish, joinery and clearance",
  "Insert or full frame",
  "Frame material",
  "Funding",
  "Ledger repair, free-standing or replacement",
  "Dimensions and surface",
];
const inputKeys = [
  "Known issues",
  "What would you change?",
  "Why does it matter?",
  "Private budget ceiling (USD)",
];
let stored, record;
function add(
  r,
  key,
  value,
  source = "Owner entry",
  ref = "Home-1 example",
  status = "Reported",
) {
  r.facts.push({
    key,
    value,
    source,
    ref,
    date: "",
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
    const el = all(".proj")[i];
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
const samples = [
  ["Roof area and pitch", "≈ 24.5 squares · 6:12 pitch", "EagleView report"],
  ["Window openings", "14 openings · sizes captured", "Hover report"],
  [
    "Alcove geometry",
    "Alcove captured · sample geometry",
    "Scan-to-Build capture",
  ],
];
function paint() {
  const active = record.projects.filter((p) => p.active).length;
  one("#eventStat").textContent =
    active +
    " active · " +
    (record.projects.length - active) +
    " candidates · Home-1";
  let count = 0;
  all("[data-report]").forEach((btn, i) => {
    const f = latest(record, samples[i][0]);
    if (!f?.value) return;
    count++;
    btn.disabled = true;
    btn.classList.add("linked");
    btn.textContent = "✓ Sample added";
    const box = one("#f-" + btn.dataset.report);
    box.querySelector(".val").textContent = f.value;
    box.querySelector(".val").classList.remove("empty");
    box.querySelector(".tag").textContent = "Illustrative report";
    box.classList.replace("connect", "auto");
  });
  const auto = 46 + count * 7;
  one("#pct").textContent =
    "Illustrative baseline coverage · " +
    auto +
    "% auto-filled · " +
    (68 - auto) +
    "% connectable · 32% owner-entered";
  one(".bar .a").style.width = auto + "%";
  one(".bar .c").style.width = 68 - auto + "%";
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
  all(".field input").forEach((el, i) => {
    const k = inputKeys[i];
    el.maxLength = 1500;
    el.setAttribute("aria-label", k);
    el.value = latest(record, k)?.value || "";
    el.onchange = () =>
      run(() => {
        add(record, k, el.value.trim());
        persist();
      });
  });
  all(".pick").forEach((el, i) => {
    const id = all(".proj").indexOf(el.closest(".proj")),
      p = record.projects[id],
      k = pickKeys[i];
    el.setAttribute("aria-label", p.name + " · " + k);
    if (p.notes[k]) el.value = p.notes[k];
    el.onchange = () =>
      run(() => {
        const value = el.selectedIndex ? el.value : "";
        if (record.activity.some((e) => e.project === id)) {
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
    (btn, i) =>
      (btn.onclick = () =>
        run(() => {
          add(record, ...samples[i], "Simulated Home-1 report", "Estimated");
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
    (a, i) =>
      (a.onclick = (e) => {
        e.preventDefault();
        alert(record.projects[i].notes["Open questions"]);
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
