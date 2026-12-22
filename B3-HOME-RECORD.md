# B3 — Home record

Projects accumulate. Measurements are reusable across projects with provenance (rough opening ≠ finished sill). Record is exportable. Supplier change does not strand the owner.

**Status.** The existing model (`04-home/model.mjs` + `app.mjs`) already supports:
- Multiple projects on the same record.
- Facts with source, date, reference, and status.
- Full JSON export and import (with confirmation).
- Local storage keyed to the browser profile (fictional data only; unencrypted).
- Activity log per project.

Supplier portability is architectural intent: the export contains the definition and provenance; it does not depend on a particular Store. No live supplier connection is implemented in this increment.

## Provenance rule

A measurement carries its source and date. Reuse across projects is allowed only when the owner explicitly selects the prior fact. Rough opening and finished sill height remain distinct keys. Changing suppliers does not erase the record.

## Export

The export is the complete record (schema `user-1/home-1/v2`). It includes facts, projects, preferences, and activity. It does not include credentials or payment data. Import replaces the current record after confirmation.

**TODO.** Add an explicit “reuse prior measurement” control that shows provenance side-by-side and requires owner confirmation before the value becomes Confirmed on a new project. Missing evidence: approved UI for the reuse dialog.

See [04-home/README.md](04-home/README.md) and [NARRATIVE.md](NARRATIVE.md).
