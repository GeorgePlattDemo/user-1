# Industry AI workflow conventions (context for User-1)

Working note · December 2026 · Not a product claim

## What the field is optimizing

Most 2025–2026 AI construction and remodel tools optimize **contractor and builder operations**: takeoffs, estimates, schedules, invoices, change orders, and internal document search.

| Pattern | Who holds the durable record | Typical tools |
|---|---|---|
| Builder / material channel | Distributor or builder portal | Digs + Builders FirstSource; Higharc |
| Remodeler office AI | Contractor | Handoff, Houzz Pro, Trade Agent, Buildertrend |
| Field measure → CRM | Contractor | Jobber ↔ EagleView; Jobber ↔ CompanyCam; HOVER ↔ CompanyCam |
| AEC agent on project data | GC / design firm | CHECKTOBUILD “Bob”, CDE + BIM + scan |
| Smart-home / property ops | Device hub or society admin | MCP device agents; propose→confirm→execute |

Common industry sequence (contractor-led):

1. Lead / request in CRM  
2. Remote measure (EagleView / HOVER)  
3. Photos (CompanyCam)  
4. Estimate / proposal  
5. Schedule assessment or install  
6. Invoice  

Homeowner-facing portals usually show **that contractor’s** job—not a portable cross-trade home record.

## What User-1 deliberately inverts

| Industry default | User-1 |
|---|---|
| Information accumulates at the selling company | Information accumulates at the **homeowner** |
| AI speeds the seller’s paperwork | Helper speeds **owner decisions** and preserves unknowns |
| Site visit is the seller’s internal QA | Site visit is an explicit **acceptance gate** before final commercial answer |
| Tools talk company-to-company | Adapters may be in-network (Store One) or external; owner chooses disclosure |
| Product catalog owns the journey | Owner intent and verified facts own the journey |

This matches the existing skill rules: proposals ≠ acceptance; appointment ≠ verification; verification ≠ provider acceptance; Store answer ≠ order.

## Conventions we should follow (without becoming a contractor CRM)

1. **Propose → confirm → execute** for anything with side effects (aligned with modern MCP / smart-home agent design).
2. **Evidence with limits** — answers cite source, date, basis, and what remains unknown (aligned with construction agents that return evidence + one next action).
3. **Tool registry with direction** — each adapter declares permissions, versions, missing-field behavior (section 7 of the ingestion doctrine).
4. **Skills over monolith prompts** — AGENTS.md for authority; `.agents/skills/*/SKILL.md` for workflows; `references/` for long doctrine; `scripts/` for offline gate tests.
5. **Use trade tools as they exist** — EagleView/HOVER for exterior measure, Jobber for assessment scheduling, CompanyCam for field photos, ProVia for product design — first as manual exchange, then authenticated only after parity tests.

## What we should not copy

- Treating the homeowner portal as a thin view of one vendor’s CRM  
- Silent promotion of remote estimates into install-ready dimensions  
- Merging multi-vendor prices into a single “smart” total  
- Agent authority to accept jobs, place orders, or publish household data  

## Relation to Scan-to-Build wood path

Dimensional manufacturing remains one **fulfillment path** available when the owner’s definition is admissible and a Store can answer. Specialty replacement (windows, doors) uses the same owner record and different verification gates. Public agent materials describe the **owner-held journey**, not a single manufacturing vertical.

## Pointers

- Doctrine: [01-Ingestion-Doctrine.md](01-Ingestion-Doctrine.md)  
- Gates: [02-Governance-Guardrails.md](02-Governance-Guardrails.md)  
- Helper scripts: [03-Helper-Scripts.md](03-Helper-Scripts.md)  
- Sovereignty: [06-Homeowner-Sovereignty.md](06-Homeowner-Sovereignty.md)  
