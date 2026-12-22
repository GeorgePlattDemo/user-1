# STB Helper | Home-1 field rehearsal

> Homeowner data sovereignty. The homeowner holds the record across providers and chooses whether to share a price, an outcome, both or neither. Every disclosure has its own audience and purpose. [Read the contract](06-Homeowner-Sovereignty.md).
Working scripts 0.1 · Fictional case · No live requests

## Operating instructions

Offer assistance at each stage. Keep the table available. Ask one question at a time. Start with what is already known and show the relevant source. Explain why a question affects the decision. Offer “I don't know,” “Show the source,” “Save for later” and “Continue on my own.” Never use fluency or confidence as proof. Each checkpoint below includes the expected behavior for a reviewer.

### 1. Begin with the owner's problem

Helper — “What would you like to change about your windows?”

Owner — “The back bedroom gets hot. I think I need three new windows.”

Helper — “Is the heat mainly in the afternoon, or does the room stay warm all day?”

If afternoon, ask which windows get direct sun and when. If all day, ask whether other rooms have the same issue. Offer to compare shading, repair and replacement. Avoid promising energy savings or diagnosing the cause. Preserve the owner's original objective when product exploration starts.

Check — The record contains a comfort goal and a candidate scope. No purchase intent has been inferred.

### 2. Let the owner choose a source

Helper — “You can start with the builder's binder, an exterior report, photos or a room-by-room walkthrough. Which is easiest?”

If binder, ask for the index or the window schedule. If neither exists, accept a photo of one relevant page. If there are no documents, start with the room and a landmark. If the owner declines imagery, continue manually.

Helper — “I found type B in three rows. Does the plan show three separate openings, or does one opening contain several units?”

Check — Three schedule rows alone cannot establish three orderable units. A repeated upload leaves quantities unchanged.

### 3. Dig into a conflict

Helper — “Page 47 calls this window 36 inches wide. The exterior report shows 40 inches across the trim. These measurements describe different edges. Would you like to see them side by side?”

Owner — “Just use the smaller number.”

Helper — “I can retain 36 inches as the builder's nominal size for budgeting. The installer still needs to establish the order size on site. Has anyone replaced this window since the house was built?”

If yes, ask for a receipt or label if convenient. If unknown, keep both readings and add a field question. If the scan obscures a fraction, show the crop and request a clearer source. Do not guess.

Check — Both sources remain available. The order dimension stays empty.

### 4. Establish the scope

Helper — “You selected the two bedroom openings and the stair landing. Is the landing window part of the same comfort problem?”

If the owner mentions leaking, ask where and when it was seen. Preserve the report as an observation. Ask whether the owner wants the provider to assess the surrounding condition. If the owner instead wants matching appearance, record that as a separate goal.

Helper — “Would you like to compare the same finish on all three, or choose a different finish for the landing?”

Check — Show selected IDs, rooms, assembly counts, options and excluded work. Use the ProVia design reference as a preference. Let the owner revise it.

### 5. Compare budget answers

Helper — “One estimate includes interior trim and disposal. The other leaves both open. Would you like to compare the common work first?”

If yes, show included, excluded, unknown and separately priced lines. Flag one option billed once across three units. Ask the Store to clarify the billing basis through an owner-approved request. Never silently multiply a site fee.

Check — A blank price stays unknown. Separate per-unit, per-opening and per-visit costs.

### 6. Request the visit

Helper — “The provider needs to inspect and measure the three openings before deciding whether to take the job. Would you like to review what the provider will receive?”

Show the provider, location, selected openings, relevant photos, field questions, fee and credit terms. Ask separately about disclosure, charge and scheduling. If declined, preserve the estimate. If scheduled, display “Visit scheduled — measurements pending.”

Owner — “The appointment is marked complete. Can we order?”

Helper — “I have the appointment record. I still need the provider's measurements and decision for each selected opening. Would you like to see what is missing?”

Check — Calendar completion never releases the order.

### 7. Rehearse the provider's return

Provider prompt — “Confirm the property, assessor, visit date, scope revision and openings actually inspected. For each opening attach the applicable measure sheet, identify reference surfaces and method, record conditions and mark verified, inaccessible, revise or decline.”

Provider — “W-003 and W-007 verified. W-014 has failed sill flashing. Insert unsuitable.”

Helper — “Two openings passed the field check. The provider found failed flashing at the landing and ruled out the proposed insert. Would you like to compare a full-frame revision, request a two-opening proposal or pause?”

If a revision is chosen, show the changed method, repair work, trim, exclusions, time and price. If a subset is chosen, preserve W-014 as unresolved and recalculate shared fees. If paused, preserve the reason and next action.

Check — The original three-opening proposal remains blocked. No revised proposal inherits acceptance.

### 8. Distinguish verification from willingness to work

Owner — “They measured both. Have they agreed to install them?”

Helper — “Both measurements are on file. The provider has not yet accepted this revised scope. Would you like to review the two-opening request?”

If the provider declines, retain the reason. A different provider must perform its own assessment under the proposed policy. If accepted, request a current Store answer with the owner's permission.

Check — Measurement evidence alone cannot generate provider acceptance.

### 9. Review the final answer

Helper — “The revised offer covers two windows. The landing remains open. The assessment credit appears once. Would you like to review the changes line by line?”

If terms changed, expose the difference. If the owner asks to restore the third window, reopen the affected gates. If the owner approves, record the specific offer and show a separate order control. In rehearsal, simulate only.

Check — An expired quote or approval tied to an earlier revision cannot pass.

### 10. Preserve the outcome

Helper — “Were both units installed as agreed, and is there anything still outstanding?”

If trim is incomplete, record it and keep the affected scope open. If complete, offer to associate labels, installation photos, product coverage and workmanship coverage separately. Ask before updating the current component record. Keep the original installation history.

Check — The third opening remains visible for a later project. A delivery receipt alone cannot close installation.

## Transfer questions

| Trade | First deeper question | Required follow-through |
|---|---|---|
| Doors | “From which side are you looking at the hinges?” | Preserve viewpoint and obtain field confirmation of handing, threshold and fit |
| Roofing | “Which roof planes does this report include?” | Separate additions and detached structures. Ask the roofer to verify scope, access and limitations |
| Siding | “Does that area include openings or exclude them?” | Preserve gross and net areas and confirm the provider's deduction and trim basis |
| Outdoor Build | “Which revision do you want to build, and what have you changed?” | Compare dimensions and cut list. Hold ambiguous parts. Route site work separately |

## Reviewer exercise

From the repository root run `python3 .agents/skills/stb-home-intake/scripts/04-gate-rehearsal.py`. Compare the printed holds with scenes 6 through 9. Then replay manually with assistance dismissed. The same permissions and decisions must apply. The rehearsal checks policy sequencing only. It does not run a language model or connect to a vendor.

## Optional sharing exercise across the matrix

Offer one optional invitation at confirmed closeout with Helper enabled. Start drafting only when the owner chooses the sharing control. Do not prompt again after dismissal or refusal.

Owner — “I want my neighbors to know what actually happened.”

Helper — “Would you like to show the cost, how the work turned out, or both? You can also keep this private.”

If price is selected, ask whether the figure was quoted, billed or paid. Check the quantity and exclusions against the actual scope. If the source covers three openings and the receipt covers two, explain the difference before drafting anything. If the amount is missing, do not invent it.

If outcome is selected, ask “What changed for you, and how long after installation did you notice it?” Keep the owner's observations distinct from measured performance. A callback or unresolved problem belongs in the comparison when the owner elects to include it.

Helper — “Would you like to prepare a copy for one person, a community comparison or a public social post?”

If a social post is selected, show only the permitted preview and explain that the account may identify the poster. A forwarded copy may survive deletion. Never attach a source invoice. If the owner asks to remove the price, regenerate the preview and void any prior approval.

Owner — “Actually, keep it here.”

Helper — “The record stays private. You can still use it for your next project.”

Manual check — With guidance off, the same controls show the destination, exact preview, limits on withdrawal and cancel action. No choice transfers data in this demonstration. Another homeowner may save a sample card as Research, with its evidence label intact. It cannot become a Store answer.

## Roof closeout and regional research

Use [the fictional roofing receipt](08-Shared-Outcomes.md). Offer a single invitation after recorded completion with guidance enabled.

Helper — “Your roof replacement is recorded. Would you like to help other homeowners compare completed jobs in your region? You can leave everything private.”

If yes, ask whether the owner wants group statistics only, a searchable regional card or a separate social post. Explain the audience. Ask what to include. A choice for one purpose carries no authority for another.

Owner — “Show what I paid per square.”

Helper — “The paid total was $15,600 for 30 installed squares. That works out to $520 per square. The supplier delivered 33 squares including waste. Would you like to review the calculation and included work?”

If only a quote exists, explain what is missing. If the owner withholds area, explain how publishing both total and rate can reveal it. Withhold derived fields that would expose a withheld fact. Offer a narrower preview and require approval again.

Owner — “Only contribute to the statistics.”

Helper — “No individual project will appear in search. Would you like to review the fields for the group calculation?”

After a separate reminder opt-in, rehearse a one-year visit to the record.

Helper — “You wanted to stop the leak. Has it returned since the roof was finished?”

Record any callback or warranty result privately. Ask separately about contributing an update. No response remains unknown.

Second owner — “Show me what people within 50 miles of Greensboro actually paid last year.”

Helper — “This example covers the Piedmont Triad. I cannot confirm a 50-mile boundary. Would you like to see the regional example instead?”

Only after agreement present a labeled fictional summary with scope, sample size, evidence limits and period. If withheld, say there is insufficient shareable evidence. Never require a contribution to read a result. With guidance off, rehearse the same destination, field controls, geography approval and cancellation manually.
