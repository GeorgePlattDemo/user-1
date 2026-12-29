# Scan-to-Build | User-1

*The owner-controlled workspace, built around a persistent home record.*

Scan-to-Build puts the individual at the beginning of the design and fulfillment chain. User-1 extends that principle across the life of the home, retaining project definitions, geometry, measurements, source records and decisions for reuse. Subsequent projects can draw on previously established information, subject to its applicability and verification.

A homeowner or contractor can define a project and obtain an independent Store answer without establishing a home record. The commercial path remains separate from the choice to save a proposed build version to the home record. Saving does not purchase anything.

Home as a Twin is the persistent record behind Returning User. Its working matrix organizes woodwork, windows, doors, siding, roofing and other home-improvement verticals across five activities: research, design/configure, quote/shop, purchase and fulfillment. Suppliers receive only the work package the owner authorizes for disclosure. Each answers independently under its own rules.

AI and agent integration. The [Helper](03-helper/README.md) uses local, inspectable knowledge, with a [provider-neutral adapter](04-home/advisory-adapter.mjs) for reviewing selected evidence, asking clarifying questions and explaining refusals. The adapter is demonstrated with [local verification](05-verification/advisory-adapter.test.mjs); external providers and live model calls remain disabled. Assistance is optional. The owner confirms decisions; the Store determines what it can supply. Automation doesn't inherit authority from competence. It earns permission to proceed through verification.

Authority. [Program](https://github.com/GeorgePlattDemo/3d-solutions-program) governs research, economic questions, evidence, contracts and [common semantics](https://github.com/GeorgePlattDemo/3d-solutions-program/blob/main/docs/DEFINITIONS.md) under Definitions 2.0 since 26 December 2026, as recorded in [the source register](02-governance/README.md). System and Store Zero remain the reference pair, not absorbed here. Store One and Store Two each decide what they can supply. User-1 retains the owner's definition and record; it does not manufacture operating results. AI never verifies a measurement, approves a purchase or authorizes work.

Status. Working software operating against modeled home and yard conditions. The demonstration supports guest exploration, a persistent home record, saved build revisions, selective disclosure, work-package export and independent yard comparisons. Commercial events, prices and manufacturing outcomes are modeled or simulated; no physical execution authority is granted. User-1 / Home-1 is the modeled demonstration owner and property.

## Follow one job

| Stage | What to try | Where to start |
| --- | --- | --- |
| G0 · Define the repair | Change the brace length and see how Store Zero answers. | [Open the reference application](https://system-candidate-production.up.railway.app/live/system-build-current.html?v=public-conformance-20261017#projects) and choose Start your own. |
| G1 · Choose what to share | Load the modeled Greensboro home, preview a request and select recipients. | [Run User-1 with four Store One profiles](docs/INDEX.md#run-the-local-demonstrations). |
| G2 · Compare two yards | Send the same brace request to Store One and Store Two. Compare their offers separately and recover a simulated receipt. | [Run the two-yard demonstration](docs/INDEX.md#run-the-local-demonstrations) or [examine the deck economics](https://github.com/GeorgePlattDemo/Store-2/blob/main/DECK-CASE.md). The deck study is an offline model. |

## Recommended review sequence

Each artifact establishes the terms the next uses.

| Order | Artifact | What it gives the reader |
| --- | --- | --- |
| 1 | This README | Authority boundaries, honest status, and the reading order for User-1. |
| 2 | [NARRATIVE.md](NARRATIVE.md) | Human journey first: how an owner carries intent and measurements across projects, and what the system does (and does not) establish. |
| 3 | [Program definitions](https://github.com/GeorgePlattDemo/3d-solutions-program/blob/main/docs/DEFINITIONS.md) · [local status and refusal profile](01-definitions/STATUS-AND-REFUSALS.md) | Shared vocabulary (see release condition above), status terms (Declared · Imported · Interpreted · Measured · Confirmed · Store-provided · Unresolved), and refusal reason codes. One authority per fact. |
| 4 | Design system (tokens, components, status bar, refusal block) | Shared presentation rules used by every surface. Phone-first. |
| 5 | Guest play and selective intake | No-account entry, then interview-style facts on save. Imported facts carry source/date/confidence; disagreements stay visible; empty means unknown. |
| 6 | Home record and work-package export | Projects accumulate; measurements reusable with provenance (rough opening ≠ finished sill). Exportable definition + measurements + configuration + labor scope + exclusions + unresolved. |
| 7 | Fenced Helper | Local guidance and a tested, disabled-by-default provider-neutral adapter. Suggestions remain Interpreted. |
| 8 | Windows work package (illustrative EagleView-type data labeled) | Sizing/exposure explained plainly; windows + labor written package with explicit exclusions and unresolved items. |

## Related homes

- [Program](https://github.com/GeorgePlattDemo/3d-solutions-program) — research purpose, evidence, and common semantics under Definitions 2.0 since 26 December 2026.
- [System](https://github.com/GeorgePlattDemo/new-system) — customer journey (reference) and predecessor vocabulary for historical reference.
- [Store Zero](https://github.com/GeorgePlattDemo/store-zero) — reference supplier.
- [Store One](https://github.com/GeorgePlattDemo/store-one) — independent yard implementation.
- [Store Two](https://github.com/GeorgePlattDemo/Store-2#where-store-two-belongs) — professional yard and local two-yard comparison.
- [Review package](https://github.com/GeorgePlattDemo/scan-to-build-review) — earlier vision and illustrative scenarios; modeled examples are not observed operating evidence.

*Define it once. Nobody downstream should have to redraw it. Keep it once, and reuse what remains valid.*
