# Narrative — User-1

This narrative is for a non-specialist. It starts with the human situation, then describes how the system is intended to carry it, and finally separates what is established from what remains unproven. No marketing claims. Every capability is fenced to what is currently demonstrated or explicitly marked under development.

## The human situation

A homeowner has several projects over time. One year they replace a window and measure the rough opening. Later they want a seat or sill under the new window. The finished sill height is different from the earlier rough opening. The same person may also want two braces cut, or an alcove insert, or outdoor work. Each time they currently re-explain the same facts to a different supplier or tradesperson.

They want to keep the useful facts (measurements with provenance, what was confirmed, what is still unknown) so the next project does not start from zero. They want to see disagreements between sources instead of having them silently resolved. An empty field should mean unknown, not assumed.

Demonstration owner and property are User-1 / Home-1 (fictional). No real customer outcomes are claimed.

## How the system is intended to carry it

The owner begins with a project idea (photograph, sketch, dimensions, or plain description). Guest play lets them explore wood projects (alcove, braces) without an account: change dimensions or species and see a modeled price change or a refusal with reason. On save, selective intake asks one plain-language question at a time (skippable, resumable, progress visible). Imported facts carry source, date, and confidence. Source disagreements stay visible.

The home record accumulates projects. Measurements are reusable across projects only with their provenance (rough opening is not finished sill). The record is exportable. Changing suppliers does not strand the owner; the definition and provenance travel with them.

A fenced Helper can ask clarifying questions, explain a refusal, and propose a value marked Interpreted (never Confirmed). It shows why the question matters and points to the record. The user controls what the Helper may see. Live AI is disabled unless a section explicitly enables a fenced behavior. AI never verifies a measurement, approves a purchase, or authorizes work.

A windows work package can load an EagleView-type report (illustrative data, labeled as such), explain sizing and exposure in plain language, configure windows plus labor, and produce a written package that is emailable for quotes. Exclusions and unresolved items are explicit. The same export format applies to other project types: definition, measurements with provenance, configuration, labor scope, exclusions, unresolved.

Status vocabulary is shared: Declared · Imported · Interpreted · Measured · Confirmed · Store-provided · Unresolved.

## Established vs unproven

**Established in this repository (or linked demonstrations):**
- Authority boundaries (User-1 owns definition/provenance/record; Store answers for supply).
- Shared status vocabulary and refusal presentation pattern (reason code + human-readable explanation + what would change the answer).
- Guest-play concept and selective-intake pattern (under development; no account required for initial exploration).
- Export format intent (definition + provenance + exclusions + unresolved).
- Helper fence (proposes only Interpreted; user controls visibility).

**Unproven / under development / simulated:**
- Full end-to-end persistence of the home record across real sessions (current state is local or demonstration).
- Live pricing or inventory against a real yard (all figures in linked System demos are modeled or simulated).
- Physical execution or machine authorization (none is granted).
- Windows package against a real EagleView report (only illustrative data is described).
- Helper beyond fenced clarifying questions (live AI disabled).

A labeled gap is acceptable. A filled-in fake is not. When a section cannot be completed honestly it remains incomplete with a TODO naming the missing evidence or decision.

See the recommended review sequence in [README.md](README.md).
