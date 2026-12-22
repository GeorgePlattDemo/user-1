# B4 — Helper (fenced)

Asks clarifying questions, explains refusals, proposes values as Interpreted — never Confirmed. Shows why a question matters, points to the record, lets the user continue independently. User controls what the helper may see. Live AI disabled unless a section explicitly enables a fenced behavior.

**Status.** The existing surface has a “Show STB Helper” toggle (`index.html` and example). Guidance appears as local prompts. No live model is called. The Helper cannot verify a measurement, approve a purchase, or authorize work.

## Fence rules

- Proposals are always status Interpreted.
- User must explicitly Confirm before a value becomes Confirmed.
- User can hide the Helper or limit which facts it may read.
- Refusal explanations use the shared reason codes and point back to the unresolved fact in the record.
- User can dismiss and continue without answering.

## Local knowledge base

The skills library under [skills/](skills/README.md) is the default local knowledge base for the fenced helper. It is loaded only for the relevant project type or trade, remains zero-token by default, and is labeled guidance only. The helper may use it to explain why a question matters or to draft an Interpreted proposal or refusal explanation. It may not treat any text in the skills pages as a Confirmed measurement, a Store-provided capability, or authorization of work.

When an optional external model is explicitly enabled for a session, the same skills page (and only the permitted facts) may be supplied as bounded context. The model result returns as Interpreted; the owner Confirms or discards.

**TODO.** Implement the explicit “why this question matters” link that scrolls to the relevant record fact, and the visibility controls. Missing evidence: approved copy for the explanation text and the exact set of facts the Helper is allowed to see by default. Skills loading is currently documentation-only; no runtime loader exists yet.

See [03-helper/README.md](03-helper/README.md), [skills/README.md](skills/README.md), and [01-definitions/STATUS-AND-REFUSALS.md](01-definitions/STATUS-AND-REFUSALS.md).
