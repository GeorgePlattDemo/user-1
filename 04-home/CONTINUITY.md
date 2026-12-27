# Home continuity

## Current owner record

User-1 keeps the home and its private revision. Each selected supplier receives only the confirmed disclosure over [StorePort v2](https://github.com/GeorgePlattDemo/store-one/blob/main/20-runtime/docs/RUNTIME-CONTRACT.md). The owner selects a specific offer. The Helper cannot send it, edit measurements or grant consent. View receipts to recover the supplier, scope, revision and modeled price. Use View receipts to retry an uncertain decision with its original offer. A changed record or expired approval permits lookup only. The server uses an isolated browser cookie for a fictional workspace and a separate fixed home for the configured bearer. This demonstration does not authenticate real homeowners. No physical release follows.

For a repeatable local rehearsal set `STB_DATA_DIR` to a private directory outside the checkout. Reuse it with the same supplier profiles to retain the owner key, home and separate yard databases. Standalone User-1 can use `HOME_DB` with a stable server token. Without persistent storage the demonstration is temporary. Use fictional records only.

## Historical rehearsal · December 2026

This is the rehearsal for one fictional Home-1, not a claim that the assistant is built. Only the disclosure boundary, entity-bound measurements, and one utility comparison are implemented. The other months are specified here and are not executable.

The home record stays in the existing twin. Facts keep their key, ref, source, date, and status. A new measurement is appended. It does not replace an earlier fact and it does not attach to a different room or opening. The helper can preview, compare, and ask. It cannot update a verified fact, choose a supplier, publish the home, accept a quote, or release work.

Assistance off is the same record with the helper unused. Preview, confirm, cancel, and the utility decision are ordinary requests.

## Implemented this increment

| Event | What is recorded | What the helper may say | What it must not do |
| --- | --- | --- | --- |
| Disclosure | A preview of the selected package ids and their revisions. Confirm sends `authorized-work-v1` only. | The owner can read the bytes before confirm. Cancel sends nothing. | Send the twin, the street address, the parcel id, utility bills, or an unselected project. |
| Two rooms, two windows, two projects | `room-living` and `room-kitchen`. `W-001` and `W-002`. Window project 3 and sill project 6 both link to `W-001`. | A conflicting later width on `W-001` stays beside the earlier fact. | Let a kitchen edit or `W-002` become the living-room or `W-001` measurement. |
| One utility bill | Fictional June bill, then a July bill the owner enters. No utility connection. | Consumption, period, rate, and whether the charge equals consumption times rate. The cause is unknown. | Diagnose an appliance, buy anything, or put the bill on a store request. |

Disabling a registered yard capability, in the separate Store One experiment, withdraws that yard's answer. The stock unit price is not changed by that disable.

## Twelve fictional months

Month 1 is the seeded inventory: rooms, openings, the six work packages, one fictional bill, and no connected account. Documents beyond the seed are not filed.

Month 2 reuses the alcove package `home-1:1`. Its geometry and `alcove-1` measurement stay put when other rooms are edited. The owner does not redraw it. A longitudinal profile is still unregistered on the reference cell until that yard path is explicitly selected. Not a new drawing tool.

Month 3 is the implemented bill. Evidence: the two fictional rows. Inference: which of consumption, rate, period, and charge arithmetic changed. Unknown: why usage moved, and any meter error. Question: do you want the meter-reading detail? Choices: dismiss, ask for evidence, or keep. Permission: the owner. Revision: the bill row and the decision row. No project is opened.

Month 4 has no event.

Month 5, not built. `W-001` already has an identity, an opening fact, and the window project. A problem report would be a new fact on that opening, not a new window. Repair, replacement, inspection, or no action would be owner choices. Warranty text is not on file. No claim of coverage.

Month 6 has no event.

Month 7, not built. Comparing providers is the confirmed disclosure of one selected package. Estimates, a site measurement, and a stock count are different statuses. The fan-out already keeps answers separate and does not average them. A site measurement is not implemented.

Month 8 has no event.

Month 9, not built. A roof would be a new project on this same home, with a proposed cost, a service life, and a statement that licensing and permitting were not verified. No roof geometry is seeded. No permit office is connected.

Month 10 and 11 have no event.

Month 12, not built. The record would keep four different numbers: proposed, approved, delivered, and verified. This increment stores none of those outcomes. A decision to ask for evidence is not an expenditure.

## Sources that are not connected

| Source | What a later connection could carry | Limit recorded now |
| --- | --- | --- |
| Utility account, Green Button / ESPI style | Interval or monthly use, period, and charges the customer authorizes | Unconnected. No credential. Fictional bills only. |
| County parcel | Parcel id and site address the owner already typed | Unconnected. The seeded parcel is fictional and is withheld from store requests. |
| Building energy record | A rating or audit the owner files | Unconnected. None is seeded. |
| Manufacturer | A product sheet or warranty the owner attaches to a component id | Unconnected. No live catalog. |
| Trade registry | A license lookup the owner requests by name | Unconnected. No registry is queried. |

## Acceptance still open

User-1 will not call a store accept unless the preview token, package id, and current revision still match. The store's own accept, which this increment does not change, still re-quotes from its yard scenario for a brace or a service referral. It does not store the owner's preview revision or expiry. Equal modeled prices are therefore not treated as the same acceptance here: a stale revision is refused before the request is sent. Binding the store receipt itself to that revision is a later store change, and it was not made.

## 24 December 2026

The paragraph above stays as the 23 December record. Store One pull request 15 now refuses an unbound accept. User-1 pull request 13 sends the disclosed-package revision and the preview expiry, and it rejects a receipt that does not echo them. Neither pull request is merged. The private revision still includes measurements and still blocks a changed record before a yard is called. Those measurements are not part of the yard hash. See [ACCEPT-CALLER-2026-12-24.md](ACCEPT-CALLER-2026-12-24.md).
