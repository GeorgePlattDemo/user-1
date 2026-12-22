# D2 — Tests

Tests for: refusal paths, provenance preservation, status transitions, partial-offer agreement, export completeness. Run them; report real output.

**Status.** Existing tests in `05-verification/` cover Home-1 record structure, window-pilot offline behavior, and browser checks. They do not yet assert the campaign-specific refusal reason codes, the seven-status vocabulary transitions, partial-offer agreement recording, or the general work-package export completeness for braces/alcove.

No new tests were executed in this increment that produce campaign-specific output. Existing test commands are documented in `05-verification/README.md`. Their prior results are not re-claimed here.

**What would verify.**
- A unit test that rejects a definition missing provenance and records `PROVENANCE_INCOMPLETE`.
- A test that preserves a conflicting measurement across export/import.
- A test that requires explicit agreement before a partial offer is marked accepted.
- An export completeness check against the B6 schema.

These tests are not yet written. No fabricated pass/fail output is reported.

See [05-verification/README.md](05-verification/README.md).
