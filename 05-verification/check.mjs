import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import test from "node:test";
import {
  blank,
  check,
  summary,
  fields,
  labels,
  library,
  types,
  details,
  choices,
  trail,
} from "../04-home/model.mjs";

const pins = {
  "01-definitions/DEFINITIONS.md": "8c9ecaae571b9063415ad3e425cda546d83649f8",
  "02-governance/3d-solutions-program/AGENTS.md":
    "1bd3059183d775073bca11507d0d1fa819af3478",
  "02-governance/new-system/AGENTS.md":
    "3a1dcbdb0cd78dbb45580463f0b2d2c7c5346b95",
  "02-governance/store-zero/AGENTS.md":
    "a185961cfe8a218217381eb8fd0b8ff7d258d344",
  "03-helper/AI-ASSISTED-INTAKE.md": "d64c3012990dfdf9036281ac0fa11dbc5874c793",
  "03-helper/critical-fit-alcove-agent-evaluation.md":
    "4e2ef708c949063f3fafe9ff5657ec97e5d8a7d2",
  "README.md": "582028f429e751edd6db763f20b83c8fa56fc78e",
};
for (const [path, sha] of Object.entries(pins))
  test(path, () => {
    const b = readFileSync(path);
    assert.equal(
      createHash("sha1")
        .update("blob " + b.length + "\0")
        .update(b)
        .digest("hex"),
      sha,
    );
  });
test("no seeded owner facts, projects or permissions", () => {
  const r = check(blank());
  assert.equal(summary(r).unknown.length, labels.length);
  assert.equal(fields.length, 6);
  assert.equal(r.projects.length + r.preferences.length + r.facts.length, 0);
  assert.deepEqual(library, [
    "Start your own",
    "Critical fit",
    "Space utilization",
    "Outdoor build",
    "Playhouse arched window",
  ]);
  assert.deepEqual(trail, [
    "Intent",
    "The bench",
    "The Store answers",
    "Your call",
    "We cut it",
    "Pick up & build",
  ]);
});
test("all candidate layouts round-trip without activation", () => {
  const r = blank();
  for (const type of types)
    r.projects.push({
      type,
      name: type,
      at: new Date().toISOString(),
      active: false,
      notes: Object.fromEntries(
        [...details, ...(choices[type] || [])].map((k) => [k, ""]),
      ),
    });
  assert.deepEqual(check(JSON.parse(JSON.stringify(r))), r);
  assert.equal(summary(r).active, 0);
  r.projects[0].accepted = true;
  assert.throws(() => check(r));
});
test("claims and unknowns stay distinct", () => {
  const r = blank();
  const f = {
    key: labels[0],
    value: "test",
    source: "Owner entry",
    status: "Owner checked",
    date: "",
    ref: "",
    at: new Date().toISOString(),
  };
  r.facts.push(f);
  assert.throws(() => check(r));
  f.status = "Unknown";
  assert.throws(() => check(r));
  f.status = "Conflicting";
  assert.deepEqual(summary(check(r)).conflicts, [f.key]);
});
test("reject invalid scope and revision", () => {
  assert.throws(() => check({ ...blank(), schema: "other" }));
  assert.throws(() => check({ ...blank(), permissions: ["send"] }));
  assert.throws(() =>
    check({
      ...blank(),
      confirmations: [
        {
          at: new Date().toISOString(),
          projects: 0,
          active: [0],
          facts: 0,
          preferences: 0,
        },
      ],
    }),
  );
});

import { upgrade } from "../04-home/model.mjs";
test("the complete source note is preserved", () => {
  assert.equal(
    createHash("sha256")
      .update(readFileSync("06-custody/CUSTODY-CHAIN.txt"))
      .digest("hex"),
    "3b9bfa930191fbbc660be1ef02c171df07203a4c8a33181ae2d9cc0f87e98576",
  );
});
test("legacy records acquire no fictional activity", () => {
  const old = blank();
  delete old.activity;
  old.schema = "user-1/home-1/v1";
  assert.deepEqual(upgrade(old), blank());
  assert.throws(() => upgrade({ ...old, activity: [] }));
});
test("a design reference must belong to the same project and already exist", () => {
  const r = blank(),
    at = new Date().toISOString();
  for (const name of ["A", "B"])
    r.projects.push({
      at,
      type: "Other",
      name,
      active: true,
      notes: Object.fromEntries(details.map((k) => [k, ""])),
    });
  r.activity.push({
    project: 0,
    stage: 1,
    note: "first",
    ref: "",
    basis: 1,
    at,
  });
  const quote = {
    project: 1,
    stage: 2,
    note: "question",
    ref: "",
    basis: 1,
    at,
  };
  r.activity.push(quote);
  assert.throws(() => check(r));
  quote.project = 0;
  check(r);
  quote.basis = 2;
  assert.throws(() => check(r));
  quote.basis = 1;
  quote.paid = true;
  assert.throws(() => check(r));
});
