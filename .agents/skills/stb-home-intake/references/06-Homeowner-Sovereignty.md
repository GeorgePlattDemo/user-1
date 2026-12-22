# Homeowner data sovereignty and voluntary sharing

Proposed User-1 contract 0.1 • Fictional examples only • No publication service

> You keep the home record. You decide what leaves it, who receives it and why. You can take your history to another provider. You can also tell other people what you paid and how the work turned out without giving them your house file. Keeping everything private must be an equally complete path.

## 1. What sovereignty means here

This is an operating commitment about custody, portability and choice. It makes no blanket claim of legal title to every drawing, third-party record or photograph. Respect applicable rights and retention obligations. A contractor can retain its own business records. The owner must be able to keep the record of the job when that relationship ends.

The [custody note](../../../../06-custody/CUSTODY-CHAIN.txt) sets the direction. The [current workspace](../../../../06-custody/README.md) is a local demonstration. A saved preference grants no access. This contract proposes the controls needed before any exchange. Nothing here authenticates local history or implements online posting.

- Start private. Give the owner access to sources, corrections, decisions, receipts and a usable versioned export with a manifest. Mark restricted originals and missing dependencies. Preserve stable local references on restoration. Test export and restore without an active supplier account.
- Keep the original goal and constraints available when a supplier changes. System owns the job definition. A Store supplies its own answer. Copy the references needed to understand each answer into the owner's record. No participant can rewrite another's evidence.
- Grant minimum access by recipient, purpose, fields, revision and duration. Reading, external AI processing, quoting, measuring, purchasing, contributing statistics and posting publicly are distinct actions. Declining optional uses cannot affect service, price eligibility or access to the record.
- Never reuse a household submission for advertising, resale, model training, unrelated projects or lead generation under a service grant. Do not send a household archive to an AI service by default. Explain recipient policies before proposing a transfer.
- Provide a history of grants, disclosures, corrections and withdrawals. Enable future access to be stopped where controlled. Make any limitations visible before consent.

## 2. Five distinct views

| View | May contain | Boundary |
|---|---|---|
| Private home record | Original sources, full scope history, address, itemized invoices, preferences, claims and disputes | Owner-controlled storage and recovery. Never a public link |
| Service packet | Only fields needed for one named recipient and action. An address may be necessary for a visit | Separate authorization for each recipient and purpose. Return results to the owner |
| Community contribution | Chosen comparable fields, grouped by broad area and period if eligible | Separate opt-in. Release only approved aggregates after disclosure-risk review |
| Searchable regional card | Separately approved completed outcome for a broad region | Individual publication permission is required. Statistics-only records cannot appear here |
| Social card | Owner-selected price, outcome or both with enough context to interpret the result | Standalone public copy. No path into the home record. A social account may identify its author |

Household members and advisers can receive narrowly scoped private copies. A named recipient can retain or forward a copy. A public post can be copied permanently. Removing a hosted link cannot recall screenshots, downloads or third-party posts. A future community aggregate must suppress small or unusual groups, restrict repeated queries that reveal a single project, and document correction and withdrawal limits. Until those rules and thresholds are independently tested, hold aggregate release. Never describe a social card as anonymous.

## 3. How the five columns use sharing

| Matrix cell | What a homeowner may choose to share | What the next owner learns |
|---|---|---|
| Research | Read voluntarily shared outcomes without contributing | Which problems, remedies and follow-up periods are comparable |
| Design | A reduced scope description, with dimensions and private plans omitted | What work the price actually covers |
| Quote / Shop | A permitted estimate or quote clearly labeled with date range and exclusions | What someone was offered |
| Purchase | A paid amount, basis, currency, quantity, fees and credits as applicable | What money actually changed hands |
| Fulfillment | Observed result, elapsed time, unresolved issues, callbacks and later corrections | Whether the original goal was met over time |

Apply [the Shared Outcomes contract](08-Shared-Outcomes.md) to invitations, searchable cards, group contributions and follow-up consent. Keep all five columns usable with sharing disabled. Within each relevant cell offer a quiet, optional action. Never require publication at closeout. A person reading a shared result may bring it into Research as context. It conveys no current offer, verified dimension, right to a quoted price, product endorsement or permission to contact the contributor.

## 4. A concrete comparison

Fictional social preview, before owner approval

> Two replacement window inserts, installed. USD 1,490 paid for both, including glass upgrade and installation. Tax, trim and disposal excluded. Three months later the owner reports less afternoon heat. One callback. No measured energy savings claimed.

A third opening required further investigation. It was excluded from this two-opening purchase. The three-opening estimate cannot serve as its denominator. Compare equivalent scope revisions, billing units, methods, geography, period, fees and exclusions. Keep offered, contracted, invoiced and paid amounts distinct. Preserve currencies and distinguish a missing price from zero. Label evidence as owner reported, document supported, provider attested or simulated only when justified. A price alone cannot establish quality. A comfort report cannot establish energy savings.

Offer separate controls for price and outcome. Preview exactly which details remain. Removing the price must remove amounts from captions, filenames and attachments too. Removing outcome must remove callback and performance details. Rebuild from allowed fields rather than hiding columns of a private export. Start with structured text and no attachments. Block raw invoices, photos, free text, embedded links, GPS, exact dates, personal names, supplier identifiers, contact details, serials, access codes, house geometry, private hashes and stable household or project identifiers. Additional media requires a separate review and authorization. Avoid sharing restricted quotations or other people's information.

## 5. What travels and what stays home

Each revision creates a new artifact. A digest lets a recipient check whether the bytes match a trusted reference. It cannot establish truth, authorship, consent, confidentiality or professional verification. A digest bundled with its payload can be replaced along with that payload. Authenticate senders and verify expected receipts independently before relying on a live exchange.

| Artifact | Required contract |
|---|---|
| Private source manifest | Schema and version, local source ID, original filename reference, media type, byte count, SHA-256 of original bytes, origin and date, source locator, rights, review state, superseded revision |
| Private derivation record | Parent references and digests, adapter version, selected observations, measurement basis, uncertainty, scope revision, conflicts and decisions. Preserve the distinction between raw file and interpreted data |
| Authorized service transfer | Versioned purpose-specific payload, scoped opaque request ID, selected revision, recipient, purpose, permitted fields, expiry and digest of exactly the transferred bytes. Store the grant privately. Require the reply to reference the request and its digest. Check identity, scope and current consent before attaching it |
| Private release decision | Owner or authorized delegate, channel and destination, purpose, selected fields, exact preview digest, source revision, approval time, expiration, revocation and submission state. No inherited permissions |
| Public copy | Version, simulation or evidence label, permitted comparison fields and optional SHA-256 of the exact disclosed payload in a separate receipt. Never include the private manifest, private digest chain, grant or household key |
| Private return receipt | Record recipient, decision reference, revision, transmitted digest, result, time and external reference if available. Reconcile uncertain submissions before retrying. Resolve corrections through a new revision |

For a machine-readable handoff, hash the exact payload bytes before transport, excluding the digest itself. Transfer those bytes unchanged with the algorithm, media type and byte count. Reject an unsupported version, invalid structure, duplicate key, stale response, scope mismatch, unexpected field or digest discrepancy. Preserve the untrusted input separately for review. Never silently replace a confirmed record. A platform that reformats text may break byte comparison. Label reformatted copies unverified unless independently reconciled. A public digest may itself link identical posts. Omit it when unnecessary.

## 6. Permission and return sequence

1. Ask what the owner wants others to learn. Offer private retention first. Select a single destination and exact fields. Establish the right to disclose each field.
2. Generate a fresh, minimal preview. Show who can see it, account visibility, possible redistribution and limits of withdrawal. Flag identifying combinations even when individual fields look harmless.
3. Require affirmative approval for this destination and these exact bytes. Any edit, revised scope, changed recipient, expired approval or withdrawal blocks release. An owner may back out without affecting the job.
4. A future authorized service must recheck permission immediately before dispatch, prevent replay and record the result. No background posts or automatic reposting. A draft, including one prepared by Helper, grants no publication authority.
5. Accept subsequent corrections and outcomes as new events. Offer a corrected public copy only with renewed consent. Revoke future controlled access on withdrawal, request removal where supported and explain what may persist.

## 7. Acceptance test

Use [the offline rehearsal](../scripts/07-sharing-rehearsal.py) with the fictional two-window result. The exercise creates previews in memory and checks local matching decisions. It has no external destination, authenticated consent, signature, live social integration or aggregate release. Rehearse with Helper on and off. Both paths must allow the same choices. Test owner export and restore separately with the existing application. Test live adapters, independent verification, replay protection, aggregation safeguards and withdrawal end to end before any real release.
