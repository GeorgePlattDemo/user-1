# B6 — Work-package export (general)

One format for all project types: definition, measurements with provenance, configuration, labor scope, exclusions, unresolved.

**Status.** The existing full-record export (`user-1/home-1/v2`) contains the raw facts and projects. It is not yet a purpose-built work-package document that a yard or installer can read without further interpretation. The windows pilot is the nearest existing example.

## Required contents (all project types)

1. Definition — what was requested (geometry, species, operations).
2. Measurements with provenance — source, date, confidence or explicit unknown; conflicts listed.
3. Configuration — owner choices (finish, fastening, method).
4. Labor scope — what work is included in the request.
5. Exclusions — what is explicitly not included.
6. Unresolved — items still open, with reason codes where applicable.

The package is portable. Changing suppliers does not strand the owner; the package travels with the record.

**TODO.** Implement a single export function that emits this structured package for any project type (braces, alcove, windows, outdoor). Missing evidence: approved schema for the package and verification that existing window-pilot data can be rendered into it without loss of provenance.

See [B5-WINDOWS-PACKAGE.md](B5-WINDOWS-PACKAGE.md) and [01-definitions/STATUS-AND-REFUSALS.md](01-definitions/STATUS-AND-REFUSALS.md).
