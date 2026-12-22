# User-1 | Ingestion and the homeowner record

> Homeowner data sovereignty. The homeowner holds the record across providers and chooses whether to share a price, an outcome, both or neither. Every disclosure has its own audience and purpose. [Read the contract](06-Homeowner-Sovereignty.md).
Working proposal 0.1 · Windows pilot · For review before adoption

## 1. Purpose and limits

A homeowner may begin with an address, a binder of specifications, a photograph, a contractor's report or a question. Preserve what each source says. Let the owner use it as far as the evidence permits. Ask the next person only for the information that remains missing, contested or theirs to verify.

A trade can agree to assess the property before agreeing to undertake the work. For specialty replacement, the responsible provider must visit the site and verify measurements before accepting the job. The owner may explore products and obtain budget figures while that gate is open. The provider may decline after inspection. A measurement visit may be separately chargeable.

This proposal supplements the [User-1 source register](https://github.com/GeorgePlattDemo/user-1/blob/03071ee8f3465790b27c28297508148f7a4ee432/02-governance/README.md). Preserve the complete upstream definitions and governance snapshots unchanged. Program governs the study. User-1 holds the home record. System governs project definition and customer decisions. Each Store owns its answer. See 02-Governance-Guardrails.md for authority and 03-Helper-Scripts.md for walkthroughs. This draft makes no live connections.

## 2. Reuse decisions

| Source | Carry forward | New work |
|---|---|---|
| [Review home intake](https://github.com/GeorgePlattDemo/scan-to-build-review/blob/a6808c434e3b57e4678ac8ab7c36614c8bc7e807/home-twin-app.html) | Four ways to establish a baseline, progressive completion, review of sources | Page-level extraction, source comparisons and component identities |
| [Review work packets](https://github.com/GeorgePlattDemo/scan-to-build-review/blob/a6808c434e3b57e4678ac8ab7c36614c8bc7e807/docs/WORKPACKET_EXAMPLES.md) | Versioned scope, failed flashing case, refusal history, separate product and workmanship records | Add pre-acceptance field verification and allow a revised subset |
| [User-1 home model](https://github.com/GeorgePlattDemo/user-1/blob/03071ee8f3465790b27c28297508148f7a4ee432/04-home/model.mjs) | Existing household context, permission choices, project table and history | Add references to evidence and external decisions without duplicating their authority |
| [Store One specialty adapter](https://github.com/GeorgePlattDemo/store-one/blob/60aaa8a58dc582dcb7fc6b6e61e9cfe016099f3d/20-runtime/adapters/specialty-manufacturer-adapter.mjs) | Separate product, options and service evaluation | Give each line an explicit billing unit and quantity, require an answer for the exact revision |

Keep demonstration records isolated. Do not carry forward seeded acceptances, preset household identities, simulated escrow, automatic quotes or automatic completion. A restored household export must be distinguishable from an incoming source document.

## 3. Entry paths

| Path | First useful record | Specific limit |
|---|---|---|
| Public records | Parcel, structure, permit, jurisdiction, date and reference | A permit does not establish the present installation |
| Existing documents | Binder page, drawing, schedule, invoice, warranty, inspection | Distinguish specified, purchased and installed |
| Authorized tools | Exterior report, scan, drawing export or field measurement | Retain coverage, units, measurement basis and gaps |
| Owner input | Room, location, photo, observation, preference or correction | Separate the owner's recollection from a current measurement |
| Project return | Linked verified findings, delivery, installed unit and service record | Completion applies only to the work evidenced |

The first four come from Review. The fifth closes the loop. Any source can be registered. An unreadable or unsupported file receives an inventory entry and a manual path. It supplies no inferred dimensions.

## 4. The builder's binder

Offer three choices at entry. Scan the index first, add a section, or start with the page relevant to today's project. A complete inventory is optional. Permit a project to begin even when the owner has no binder.

1. Record who supplied the binder, property and structure, original date, edition, known additions, missing pages and whether the set describes plans, selections or completed construction.
2. Preserve page order and both printed and scanned page numbers. Retain a reference to the original, including foldouts and handwritten revisions. Flag illegible fractions. Ask for a clearer image of the affected row only.
3. Index sections using the worksheet below. Allow arbitrary additional headings. Distinguish absent, unavailable, withheld and awaiting review.
4. Link a schedule mark to its room and elevation. A repeated type mark can describe several units. Keep type, physical opening, assembly and individual unit separate.
5. Show extracted values beside the page region. The owner may confirm transcription, dispute a match or defer. Preserve the old value and the reason for a correction.
6. Compare later substitutions, receipts and service calls before treating the original specification as current. Return unresolved differences to the assessment checklist.

| Section | Capture when supplied |
|---|---|
| Index and parties | Builder, subcontractor, handover date, document issue and contact permissions |
| Site and structure | Survey, footprint, additions, levels, north arrow, plan revision |
| Rooms and elevations | Room aliases, wall, level, landmarks, view direction |
| Openings | Mark, count, size basis, handing convention, glazing, finish, installation detail |
| Roof and exterior | Roof planes, siding, trim, penetrations, drainage, material schedules |
| Interior | Cabinet elevations, millwork profiles, finishes, flooring, paint codes |
| Equipment and utilities | Location, model, serial, service instructions, date and warranty |
| Changes and closeout | Change orders, substitutions, inspections, dated photos, as-built drawings |
| Continuing ownership | Repairs, invoices, replaced components, transferable coverage, next service |

## 5. Shared structure

Use one envelope per submission and one observation per claim. A source can support many claims. A component can have many sources. A project refers to a selected snapshot of those claims. Later imports cannot silently change that snapshot.

| Record | Minimum information |
|---|---|
| Submission | ID, schema version, home, structure or pending match, channel, submitting actor, receipt time, purpose, permissions |
| Source | ID, original reference, author if known, document date, version, page or region, adapter and version, readable status |
| Subject | Stable ID, parent, kind, aliases, location, effective dates and replaced-by relationship |
| Observation | ID, source locator, subject or unresolved candidate, attribute, original text, value, unit, reference surfaces, date, basis, allowed uses, uncertainties |
| Reconciliation | Compared observations, match decision, reason, deciding actor, time, unresolved questions, prior decision |
| Scope | Project, revision, selected subjects, selected options, service boundaries, exclusions, quantities, evidence references |
| Assessment | Provider, assessor, visit time, subjects inspected, field sheet, method, measurements, conditions, limitations, disposition and revision |
| Decision | Actor and authority, action, exact scope, evidence, timestamp, status, reason, prior event |
| Outcome | Delivered and installed identities, exceptions, acceptance, warranty references, completion evidence, subsequent service |

Unknown values remain null with a reason. Preserve original precision, units and viewpoint. Distinguish a missing attribute from a measured zero. A normalized value must reference its conversion. A derived value must identify its inputs and method.

### Example observation

```json
{
  "schemaVersion": "0.1",
  "submissionId": "SUB-01",
  "homeId": "Home-1",
  "subjectId": "W-014",
  "observationId": "OBS-47",
  "sourceId": "BINDER-01",
  "locator": {"printedPage": 47, "row": "B", "scanPage": 51},
  "attribute": "width",
  "raw": "36 in nominal",
  "value": 36,
  "unit": "in",
  "reference": "nominal unit size",
  "basis": "builder schedule",
  "observedOn": null,
  "unknownReason": "schedule has no installation date",
  "allowedUses": ["research", "design", "budget"],
  "openQuestions": ["Was this unit substituted or later replaced?"]
}
```

## 6. Reconciliation rules

- Check property and structure before component matching. A detached garage and the main house may use the same opening marks.
- Compare location, level, elevation, adjacent features and room aliases. Require a decision when two candidates fit. Never merge on dimensions alone.
- Record exterior trim span, masonry opening, rough opening, frame, visible glass and order dimensions separately. Two different bases may both be accurate. Do not average them or invent deductions.
- Distinguish orientation from exposure. West-facing is a direction. Shading, season, overhangs, neighboring structures and the owner's experience inform a separate assessment.
- Distinguish evidence quality from authority. Clear OCR can reproduce an obsolete specification perfectly. A provider's signed finding may be authoritative for only one opening and method.
- Reimporting the same source and revision should produce no duplicate subjects or fees. Retain new editions separately. Show exactly which projects depend on changed evidence.

## 7. Tool interfaces

These are proposed handoffs. Public documentation supports the capabilities linked below. Account access, commercial permission, field availability and integration tests remain separate prerequisites.

| Work | Tool or format | First usable exchange | Guard against |
|---|---|---|---|
| Binder intake | Phone scan, PDF, OCR, CSV, XLSX | Page crop and owner-reviewed transcription or schedule row | Dropped fractions, merged cells and duplicate pages |
| Building handover | [COBie](https://nibs.org/nbims/v3/cobie/1-1), IFC | Map spaces, types and components where supplied | Confusing a proposed model with actual construction |
| Exterior takeoff | [EagleView sample](https://www.eagleview.com/wp-content/uploads/2022/05/Walls-Windows-Doors.pdf) | Import report, preserve page and elevation, review trim-inclusive dimensions | Treating exterior spans as order sizes |
| Measured model | [HOVER JSON](https://developers.hover.to/reference/get-json-measurements) | Authorized export with model ID and response version | Assuming every response contains individual openings |
| Product selection | [ProVia Design Center](https://www.provia.com/design-center/) | Owner supplies saved design reference or selection sheet | Treating a design as a dealer order |
| Assessment scheduling | [Jobber assessment](https://help.getjobber.com/en/articles/schedule-an-assessment/) | Request reference, appointment and assigned assessor | Treating a scheduled or completed appointment as verification |
| Field documentation | [CompanyCam photo report](https://help.companycam.com/en/articles/17339716-creating-a-report-using-documents), provider measure sheet | Labeled photos plus attributable field return | Inferring sign-off from a photograph |
| Outdoor Build | PDF, DXF, SVG, STEP, cut list | Preserve source revision, scale, units, materials, quantities and explicit dimensions | Inferring structural approval from a geometry file |
| Store and dealer | Itemized quote, CSV or authorized business interface | Match line IDs, pricing unit, revision, exclusions and validity | Repeated site charges or omitted per-unit options |

Every adapter must declare direction, supported versions, required permissions, field mappings, missing-field behavior, example input and expected output. Start with manual exchange. Add an authenticated interface only after testing equivalent results and failure handling. An unavailable connector must leave the draft resumable.

## 8. The five-column table

| Column | Owner action | Evidence to advance |
|---|---|---|
| Research | Inspect sources, mark likely openings and identify priorities | A named candidate can start at Idea even with missing facts |
| Design / Configure | Define controls at Intent, adjust choices at the Bench | Owner confirms a specific draft and any unknowns |
| Quote / Shop | Compare budgets, authorize assessment, review findings and revised scope | Provider completes field verification and separately accepts exact scope before final commitment |
| Purchase | Review the Store's current answer and approve terms | Exact provider, scope, Store offer and owner approval agree, then a separate authorized order action |
| Fulfillment | Track receipt, installation, exceptions and acceptance | Evidence reconciles the delivered result to the agreed scope |

Keep the visit inside Quote / Shop. Show a visible hold on Purchase. A homeowner can leave and return without losing work. The provider can decline without erasing the homeowner's definition.

## 9. Transfer to other trades

Doors require opening identity, handing and viewpoint, threshold, jamb, clearance and site conditions. Roofing separates measured planes from provider findings on access, substrate and exclusions. Siding separates gross elevation area from deductions, trim and concealed conditions. Require the responsible specialty provider's visit and measurements before taking each replacement job. Record concealed conditions that cannot be inspected and the agreed process for later discoveries.

Outdoor Build separates plan interpretation, material takeoff and Store capability. A materials-only request follows its applicable Store checks. Adding specialty site work activates that scope's field gate. Each trade must supply its own applicable checklist. Unknown requirements hold the affected decision.

## 10. First demonstration

Start with 14 example openings. Select three. Import a binder row twice and a trim-inclusive report once. Preserve three selected openings. Show preliminary options and the assessment fee separately. Two openings clear. One has a sill concern. Compare a revised full-frame proposal with a two-opening alternative. Require a fresh answer for the chosen scope. Return the installed products and preserve the unresolved third opening if deferred.

Measure repeated entry, unresolved matches, corrections, provider time on site, changes after verification, unexpected charges and callbacks. Count owner effort as well as Store effort. A successful pilot preserves every necessary professional decision while reducing repeated clerical work.

## 11. Bring an outcome into Research

Use [Shared Outcomes](08-Shared-Outcomes.md) to move a voluntarily contributed result from Fulfillment into another owner's Research. Retain the period, scope, evidence class and limitations. Never import another household's outcome as this home's baseline, provider verification or Store price.
