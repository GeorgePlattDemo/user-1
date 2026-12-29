# STB Helper across the home

The static guide starts off and displays local prompts. The [server Helper](../04-home/helper.mjs) reads [trade guidance](../skills/README.md) and can answer locally. The demo never calls a model provider, even when a key is present. A future provider requires separately verified, scoped consent.

The [provider-neutral advisory adapter](../04-home/advisory-adapter.mjs) is a working integration boundary, exercised with in-process model/agent stand-ins. A future trusted host can supply a provider callback to `runHelper({ advisory: request }, tools, context)`. The public server supplies no such context, even when provider keys are present. No external network provider, public consent UI or automatic evidence selection is implemented.

`prepareAdvisory(request)` previews the exact JSON bytes and digest of a provider, project, revision, purpose, question and selected evidence excerpts. The host must collect specific owner approval of those bytes, bind it to the provider and expiry, and implement `isCurrent` to check owner identity, consent and current revision before and after the call. The host is responsible for obtaining and validating that consent; a digest alone does not establish it. The callback receives that payload and an abort signal, not record access or tools. One bounded call returns only Interpreted questions or explanations with references to the approved excerpts. Extra authority fields, undisclosed references, failed calls and stale approvals are refused. A trusted future provider still needs an independent privacy and security review before activation. [Executable checks](../05-verification/advisory-adapter.test.mjs) exercise this boundary.

Both paths offer Interpreted suggestions. Only an explicit owner action saves a measurement. Neither path confirms facts, accepts a quote or authorizes work. [Authority tests](../05-verification/helper-authority.test.mjs) use a mocked model.

[B4](../B4-HELPER.md) still calls for owner control over visible facts, explanations linked to the affected record and the option to dismiss or continue independently. Do not assume per-fact provider controls are implemented. [Intake](AI-ASSISTED-INTAKE.md) and [critical fit](critical-fit-alcove-agent-evaluation.md) are source examples.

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
