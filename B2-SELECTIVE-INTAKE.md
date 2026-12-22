# B2 — Selective intake on save

Interview-style, one question at a time, plain language, skippable, resumable, progress visible. Imported facts carry source/date/confidence; source disagreements stay visible; empty means unknown.

**Status.** The existing Home-1 example (`04-home/example.html` + `model.mjs`) already collects facts with source, date, status, and reference. It is not yet a strict one-question-at-a-time interview that appears only on save. The current example is a full intake overlay with multiple sections. Progress is shown as an illustrative coverage bar (46% auto-filled etc. — ILLUSTRATIVE). No live AI.

## Required behavior

- Triggered on first save of a project, not on landing.
- One plain-language question at a time.
- Skippable; skipped items remain Unresolved.
- Resumable; progress indicator shows answered / remaining.
- Imported facts retain source, date, and confidence (or explicit unknown).
- When two sources disagree, both remain visible; status stays Conflicting or Unresolved until the owner Confirms one.
- Empty field = unknown. No silent default.

## Mapping from existing model

`model.mjs` already defines:
- `sources` (Owner entry, Assessor, EagleView report, Scan-to-Build capture, …)
- `statuses` (Reported, Estimated, Dated, Conflicting, Owner checked, Unknown)
- fields grouped by section (Property, Permits, Envelope & measurements including Alcove geometry and Finished sill height, …)
- prompts that ask about finished vs rough, provenance, etc.

These are compatible with the campaign status vocabulary once mapped:
- Owner entry → Declared or Confirmed
- Report import → Imported
- Helper suggestion → Interpreted
- Site measure → Measured
- Store return → Store-provided
- Missing or conflicting → Unresolved

The existing `check()` function enforces structure and preserves the record. It does not invent values.

## Provenance example (from existing pattern)

Finished sill height (Imported from prior window project or Measured on site) is distinct from rough opening. Both can coexist. If they disagree, the conflict remains visible. The owner must Confirm which value applies to the current project.

**TODO.** Convert the existing multi-section intake into a one-question-at-a-time flow that appears only on save, with a visible progress indicator matching the design system. Missing evidence: owner-approved question sequence and exact confidence scale.

See [04-home/README.md](04-home/README.md) and [01-definitions/STATUS-AND-REFUSALS.md](01-definitions/STATUS-AND-REFUSALS.md).
