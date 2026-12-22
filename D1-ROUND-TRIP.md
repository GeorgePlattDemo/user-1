# D1 — User-1 ↔ Store One round trip

Definition out, answer/refusal back, decision recorded, packet exported. Demonstrated with braces and alcove.

**Status.** UNVERIFIED. No end-to-end test currently exercises a definition leaving User-1, receiving a structured answer or refusal from Store One, recording the decision, and exporting the packet for the braces or alcove examples. The windows pilot is the nearest existing partial exercise and is offline or loopback only.

## Required sequence

1. User-1 emits the definition (braces or alcove) with provenance.
2. Store One evaluates and returns quote or refusal with reason codes.
3. Owner decision is recorded on the User-1 record.
4. Work package is exported (definition + measurements + configuration + labor scope + exclusions + unresolved).

All prices remain MODELED. No physical execution.

**What would verify it.** A scripted test that sends a fixed braces definition, receives a refusal or partial offer using the shared reason codes, records the decision, and produces an export whose contents match the required package format. Currently absent.

See [B1-GUEST-PLAY.md](B1-GUEST-PLAY.md) and Store One [C2-ANSWER-ENGINE.md](https://github.com/GeorgePlattDemo/store-one/blob/temp-a1-readme/C2-ANSWER-ENGINE.md).
