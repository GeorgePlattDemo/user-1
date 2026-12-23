# STB Helper across the home

The current guide uses local prompts selected by the page and intake section. It starts off. No model, background processing, record transmission or agent action runs. [System’s full specification](AI-ASSISTED-INTAKE.md) and [Program’s critical-fit experiment](critical-fit-alcove-agent-evaluation.md) govern the respective source examples.

Local trade guidance for the fenced helper lives in the [skills library](../skills/README.md). It is zero-token by default, loaded only for the relevant section, and produces Interpreted proposals only.

The 23 December home increment is indexed in [the home status](../04-home/STATUS-2026-12-23.md). The helper still does not send the record or accept a quote. The unimplemented months are in [CONTINUITY.md](../04-home/CONTINUITY.md).


## Design for additional projects

A future helper request should identify the owner session, project, stage, current revision, purpose and permitted evidence references. A separate permission check must restrict both retrieval and output to that scope. Show the exact data proposed for any external model before consent. A whole-home request must enumerate permitted projects. Never send an entire record by default. Refuse stale, revoked or mismatched access even when an answer is cached.

Use a common interface for interchangeable providers. Supply stage-specific tools with read-only access and bounded time and cost. Return proposed questions, supporting references, uncertainty and dependencies. Keep receipts of the scope and revision without retaining the underlying private prompt by default. No provider may publish edits or authorize execution. Recheck dependencies when an owner changes a shared fact. Preserve the previous revision.

| Stage | Useful assistance | Stop or ask |
| --- | --- | --- |
| Home and evidence | Identify gaps and dates | Conflicting measurements or uncertain authority |
| Idea | Separate related goals | Ask before creating or combining projects |
| Intent | Suggest required controls | Owner confirms requirements |
| The bench | Explain effects and alternatives | System computes the result |
| The Store answers | Compare scope, exclusions and basis | Missing or stale answer stays missing |
| Your call | Explain work left to the owner | No inferred consent |
| We cut it | Explain reported status | No physical instruction or release |
| Pick up & build | Organize labels, evidence and discrepancies | No inferred acceptance |
| Maintenance | Revisit dependent projects | Recheck applicability before reuse |

## First cross-project test

Record an old sill height. Open a window replacement and a window-seat idea. Add a conflicting finished height. Today the owner can inspect both values and record the dependency manually. A future helper must identify which value applies, or ask, before suggesting reuse. Test with access to only one project, with consent withdrawn, with a malformed provider reply and with the helper disabled. The owner must always be able to proceed manually without losing the conflict. These cross-project assistance tests are proposed.
