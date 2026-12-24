# Accept caller, 24 December 2026

This note does not rewrite [STATUS-2026-12-23.md](STATUS-2026-12-23.md) or [CONTINUITY.md](CONTINUITY.md). Those files still contain the 23 December statement that the store receipt was unbound. That was true then.

Store One pull request 15 refuses an accept that does not carry `approvalRevision` and `previewExpiresAt`. The revision is the disclosed package only. User-1 at `0924870aea83795ed1456f10f8ce0c14d40b34d2` posted `{ package }` and kept a private revision over the full definition and measurements. A direct accept of the brace then came back `PREVIEW_BINDING_MISSING` instead of the yard's own `ADMIN_HOLD`.

This caller keeps that private revision. A changed measurement still returns `REVISION_STALE` and calls no yard. An expired preview still returns `EXPIRED` and calls no yard. The body sent to `/v1/store-accept` is `store-accept-v1`: the projected package, the disclosed revision held at preview, and that preview's expiry. If the receipt does not echo both, User-1 returns `BINDING_MISMATCH` and does not present the receipt as accepted.

The disclosed revision and the private revision are different hashes. Sending the private one would not match the package the yard receives.

Confirm still calls every configured yard. Accept is still one named yard, and a yard the owner did not select cannot yet be excluded, because that list does not exist. `physicalRelease` stays false. No merge and no average.

Checked with Node v22.24.0 against Store One `5146225168bd68011fd805ca7b804784590bbfd8`. The caller change is pull request 13, https://github.com/GeorgePlattDemo/user-1/pull/13, and it is not merged.
