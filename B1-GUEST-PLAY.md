# B1 — Guest play

No account, no intake. Land → pick a wood project → change dimensions or species → see modeled price change or refusal with reason.

**Status.** The interactive surface that recalculates on change is not yet implemented in this repository. The flow below is the required behavior. Worked examples distinguish the Store One study inventory from simulated runtime budgets. All prices and availability are MODELED. No customer outcomes are claimed.

Demonstration owner/property remains User-1 / Home-1 (fictional).

## Flow

1. Land on the guest surface (current `index.html` is the nearest existing entry; it still requires local storage and does not yet offer the dimension/species controls described here).
2. Pick a wood project: Alcove insert or Braces.
3. Adjust finished length, species, or spot requirement.
4. The surface shows either:
   - a MODELED price drawn from the current inventory edition, or
   - a refusal block (reason code + human-readable explanation + what would change the answer).
5. Unresolved items and remaining customer work stay visible. No success-only path.

## Worked example — Braces (MODELED)

Definition (owner-declared):
- Two pieces, finished length 16 in, parallel 30° face miters, centered spot on each.
- Species: SPF untreated (existing SKU class).

From existing modeled stock (`stock.csv`):
- SPF-2X4-8, 430 USD cents per piece, on-hand 12 (MODELED).

The modeled study plan allocates one 96-inch parent to both finished pieces. Section 19 charges the selected parent quantity once. The modeled material is 430 cents for the pair. With 601 cents of modeled machine work the 16-inch study total is 1,031 cents.

The Store One runtime independently prices the corresponding modeled parent at 484 cents. Its simulated budget is 1,085 cents for 16 inches and 1,087 cents for 18 inches. The modeled machine charge increases by two cents. See [Store One C3](https://github.com/GeorgePlattDemo/store-one/blob/main/C3-FOLLOW-ONE-JOB.md) for the three catalog bases.

D-001 registers `MITER_LIMITED` through 45° and `SPOT_ON_LOCATION`. The local CLI exercises both. Interactive guest controls remain pending.

**Refusal example**
- Code: `DIMENSION_OUT_OF_ENVELOPE`
- Explanation: A requested 46° miter exceeds the 45° limit.
- What would change the answer: The owner revises the angle or chooses a yard that supports the requirement.

A partial offer (cut only, spot unfinished) would use `PARTIAL_OFFER_REQUIRES_AGREEMENT` and `SPOT_NOT_FINISHED_HOLE`. Customer agreement is required; a spot is never a finished hole.

## Worked example — Alcove (MODELED)

The illustrative economy insert uses select 1×8 boards. The base edition refuses missing boards. The [SELECT-1 exercise](D1.2.md) returns a modeled $411.92 at both 65 and 66 inches and refuses cherry machining under a declared yard restriction. Scribing, finish, final drilling, hardware fit and installation remain open.

**TODO.** Implement the interactive guest controls that read the modeled inventory edition, recompute on dimension/species change, and render the refusal block. Missing evidence: approved component markup from the design system and a verified mapping from finished geometry to parent stock without inventing waste or machine time.

See also [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md) and [01-definitions/STATUS-AND-REFUSALS.md](01-definitions/STATUS-AND-REFUSALS.md).
