# B1 — Guest play

No account, no intake. Land → pick a wood project → change dimensions or species → see modeled price change or refusal with reason.

**Status.** The interactive surface that recalculates on change is not yet implemented in this repository. The flow below is the required behavior. Worked examples use only figures already present in Store One’s modeled inventory edition (`09-inventory/stock.csv`, source marked M). All prices and availability are MODELED. No customer outcomes are claimed.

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

A 16 in finished length can be cut from an 8 ft parent (MODELED board choice; actual usable length after miters and waste is not calculated here).

MODELED material only (two pieces): 860 USD cents. Labor, time, and machine seconds are not calculated in this edition and remain Unresolved.

If the owner changes length to 18 in, the same parent board class still covers it (MODELED). Price for material remains the same parent SKU in this inventory edition. Capability for the 30° miter and centered spot is not registered in the current Store One capability set examined for this increment; therefore a full manufacturing answer is refused.

**Refusal example**
- Code: `CAPABILITY_NOT_REGISTERED`
- Explanation: The yard has not declared a registered operation for a centered spot on a face-mitered brace.
- What would change the answer: Owner removes the spot requirement, or Store registers the operation and envelope.

A partial offer (cut only, spot unfinished) would use `PARTIAL_OFFER_REQUIRES_AGREEMENT` and `SPOT_NOT_FINISHED_HOLE`. Customer agreement is required; a spot is never a finished hole.

## Worked example — Alcove (MODELED)

Alcove geometry is listed as a measurement field in the existing model (`04-home/model.mjs`). No completed modeled price for an alcove insert appears in the current inventory or price-book files examined. Material could draw from panel lines (e.g., domestic birch veneer core sheet at 11900 USD cents, MODELED), but finished dimensions, scribing, and joinery are Unresolved.

Changing species from birch to maple panel would substitute the corresponding modeled sheet price from `stock.csv`. Until a full definition (opening width/height/depth with provenance, finish, and fastening) is Confirmed, the answer remains Unresolved or refused for missing requirements.

**TODO.** Implement the interactive guest controls that read the modeled inventory edition, recompute on dimension/species change, and render the refusal block. Missing evidence: approved component markup from the design system and a verified mapping from finished geometry to parent stock without inventing waste or machine time.

See also [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md) and [01-definitions/STATUS-AND-REFUSALS.md](01-definitions/STATUS-AND-REFUSALS.md).
