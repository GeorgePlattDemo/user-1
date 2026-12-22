# B4 — Helper (fenced)

Asks clarifying questions, explains refusals, proposes values as Interpreted — never Confirmed. Shows why a question matters, points to the record, lets the user continue independently. User controls what the helper may see. Live AI disabled unless a section explicitly enables a fenced behavior.

**Status.** The existing surface has a “Show STB Helper” toggle (`index.html` and example). Guidance appears as local prompts. No live model is called. The Helper cannot verify a measurement, approve a purchase, or authorize work.

## Fence rules

- Proposals are always status Interpreted.
- User must explicitly Confirm before a value becomes Confirmed.
- User can hide the Helper or limit which facts it may read.
- Refusal explanations use the shared reason codes and point back to the unresolved fact in the record.
- User can dismiss and continue without answering.

**TODO.** Implement the explicit “why this question matters” link that scrolls to the relevant record fact, and the visibility controls. Missing evidence: approved copy for the explanation text and the exact set of facts the Helper is allowed to see by default.

See [03-helper/README.md](03-helper/README.md) and [01-definitions/STATUS-AND-REFUSALS.md](01-definitions/STATUS-AND-REFUSALS.md).
