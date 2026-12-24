# Wood intake, 24 December 2026

This does not rewrite the wood paragraph in [STATUS-2026-12-23.md](STATUS-2026-12-23.md). That paragraph still records what the route did on that date: the home export arrived at User-1, and [envelope.mjs](envelope.mjs) projected a substituted submission before the supplier call.

`/v1/home-1/wood-budget` now accepts only the owner-confirmed submission that `verifySubmission` accepts, as the exact posted bytes. A body whose schema is `work-package-v1` or `whole-of-home-v1`, or whose `twin.schema` is `home-digital-twin-v1`, is `409` with `CONFIRMED_SUBMISSION_REQUIRED` and `transmitted: false`. The supplier transport is not called. A non-canonical body is still `400`. A confirmed submission is still forwarded and the supplier answer is returned.

The same refusal is on `/v1/home-1/window-budget`. That route had the same projection. A confirmed window job, the object `requestFor` already builds, is unchanged. The cluster posts that job for `W-001` and still records the modeled ProVia `SUPPORTABLE` answer. The cluster does not post a confirmed wood submission. It asserts the export refusal. The confirmed wood path is [wood-intake.test.mjs](../05-verification/wood-intake.test.mjs), with a stub answer, plus the existing wood HTTP rehearsal.

`projectWoodSubmission` is still in [envelope.mjs](envelope.mjs). The route does not call it. It still substitutes job `11111111-1111-4111-8111-111111111111`, revision `r1`, and the date `2026-06-01T15:00:00.000Z`. There is no owner-side step that builds a confirmed submission from a selected package while keeping that package's own job and revision. No new endpoint was added for that.

Checked with Node v22.24.0. On `29847e57c1568149ca7ccfb74dbc9b5330bd0821`, before this change, the new test received `200` for a `work-package-v1` body.
