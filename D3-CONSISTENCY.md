# D3 — Cross-repo consistency check

Terminology, status vocabulary, reason codes, figures.

## Findings

1. **Status vocabulary** — Campaign requires Declared · Imported · Interpreted · Measured · Confirmed · Store-provided · Unresolved. Existing `04-home/model.mjs` uses Reported · Estimated · Dated · Conflicting · Owner checked · Unknown. **Not yet aligned.** Mapping proposed in B2; code not changed in this increment to avoid silent breakage.

2. **Reason codes** — New codes defined in `01-definitions/STATUS-AND-REFUSALS.md` in both repos. Not yet referenced by executable code in either repository.

3. **Figures** — Modeled stock prices from Store One `stock.csv` are used only in documentation (B1, C3) and labeled MODELED. No other prices introduced.

4. **Terminology** — “Individually defined work” preferred; no “small orders” or “modest” used in new files. No persona named Sarah. Demonstration remains User-1 / Home-1.

**Unfixed.** Status vocabulary alignment in `model.mjs` and any consuming code. Reason codes not yet consumed by an answer engine.

See [01-definitions/STATUS-AND-REFUSALS.md](01-definitions/STATUS-AND-REFUSALS.md).
