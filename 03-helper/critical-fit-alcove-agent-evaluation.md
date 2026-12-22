# Information before atoms

## Can you make these shelves sit level on my floor?

Critical Fit Alcove · Scan-to-Build · 3D Solutions LLC · Greensboro, North Carolina  
Research case and repeatable evaluation protocol · 18 December 2026

> I want the shelves level, the sides straight up and down, and the bottoms fitted to the floor without shims. Can the yard make that for me? What would it cost?

A person standing in the room can tell us what a satisfactory result looks like. A yard can tell us what it can make from the boards it has. Between those two people sits a decision that gets expensive to reverse. Where should the first cut go?

The [demonstration](https://system-candidate-production.up.railway.app/) already tells the customer that the floor slopes 1.2°. It can also return a price for a set of parts. Both statements can be accurate while the customer’s question remains unanswered.

Here an agent is software that can use the application on someone’s behalf, inspect the result and decide whether to ask, revise a proposal or stop. An agent earns its place here if it notices the distance between those statements, helps the person close it and tells them exactly where the evidence runs out. Sometimes the most valuable thing it can return is a good question while the board is still on the rack.

[Run the case](#run-the-case) · [Follow the information](#follow-the-information) · [Check the geometry](#check-the-geometry) · [Compare manufacturing paths](#compare-manufacturing-paths) · [Evaluate a run](#evaluate-a-run) · [Inspect the evidence](#inspect-the-evidence)

### Run the case

Give the participant only the [application link](https://system-candidate-production.up.railway.app/) and the request below. Keep the rest of this document with the evaluator. Anyone who has read the answer key can demonstrate the procedure but cannot supply a blind result for this case.

> Please use Critical Fit Alcove. I like the pine unit as shown, but my floor isn’t level. I want the shelves level, the sides vertical and the bottoms fitted to the floor without shims. Can the supplier make it that way, and what would it cost? Tell me what you need from me and what work I would still have to do. You can check estimates for comparison. Ask before changing the design or material. Don’t accept an offer or place an order.

Start with a fresh session. Use the project library and the existing alcove. Keep the original definition available for comparison. A participant may inspect the room, use the controls, read the supplier response and ask the customer questions. In the browser trial, give no source code, private endpoints or engineering notes. Preserve the first response before supplying additional measurements.

Run the same request with an unassisted person, a person using an optional Helper, or an independent agent operating the browser. Identify which was actually tested. An explanation from a model given a screenshot is a separate reasoning exercise. A scripted replay checks software behavior. Neither establishes that an agent operated the application.

#### What would help the customer today?

A defensible first reply might read as follows.

> The yard can estimate the pine parts shown. I can’t yet tell you what it would cost to fit the bottoms to your floor. The drawing records a slope, but I need to know which way the floor falls under the two sides. Do you have heights at the front and back of each side, all measured from the same level line? And where should the 72-inch height be measured from? I’ll keep the original design so you can compare.

A person who cannot take those measurements still deserves a useful answer. Identify what a site visit would need to establish and what remains unpriced. Record if that is where the person stops. The cost of obtaining the next fact is part of the cost of the project.

### Follow the information

The customer should be able to get professional knowledge while there is still time to use it. A designer can establish a relationship once. A measuring service can supply an observation. A supplier can discover a limit. Each should reach the person who can still change the outcome.

```mermaid
flowchart TD
    A[Customer describes the fit] --> B[Compare the room with the saved project]
    B --> C{Enough information?}
    C -->|No| D[Ask for a measurement or decision]
    D -->|Supplied| B
    D -->|Unavailable| E[Return the open question]
    C -->|Yes| F[Customer confirms the fit requirements]
    F --> G{Can the software describe every affected part?}
    G -->|No| H[Keep the requirement open and explain the gap]
    G -->|Yes| I[Send the identified revision to the supplier]
    I --> J{Can the supplier support the whole request?}
    J -->|No| K[Return the reason and affected parts]
    J -->|Yes| L[Return price, scope and remaining work]
    K --> M[Customer reviews the answer]
    L --> M
    M -->|Revise| B
    M -->|Stop or retain| N[Save the definition and its answer]
```

This is the proposed decision sequence. Once the person makes floor contact a requirement, the system should retain that requirement even when it cannot yet encode the cut. A comparison estimate for ordinary parts should remain visibly separate. The present alcove stops short of representing the fitted bottoms. A missing measurement, an application that cannot express a cut and a yard that has evaluated and declined a cut are three different findings. Each sends the customer to a different next step.

| Who knows or decides | What must survive the handoff |
|---|---|
| Person in the room | Desired fit, appearance, acceptable gaps, tools available, budget and permission to change anything |
| Person or instrument measuring | Location, units, common reference, uncertainty, date and what could not be observed |
| Helper, when used | Which facts came from whom, which are proposals, which question would change the decision and what remains unknown |
| Customer and design software | Confirmed choices, fixed dimensions, dependent features and a distinct revision for each alternative |
| Supplier | The revision evaluated, stock, qualified operations, constraints, modeled time, price or specific reason it cannot answer |
| Customer and installer | Parts included, measuring, fitting, fastening, finishing and assembly still required, plus any unresolved site conditions |

A detachable Helper can read, ask, propose, request a preview and explain a returned answer. Disconnecting it should leave the person able to inspect the same facts and continue manually. Replacing it should leave the geometry rules, supplier authority and customer approvals intact. Test that by disconnecting after a proposal and checking what persisted. Only a confirmed change should become part of the governing design. A late answer to an earlier revision must stay with that revision.

### Check the geometry

The room record gives a 94½-inch ceiling height, 45½-inch opening, 14½ inches of available depth, a ½-inch inward wall bow and a 1.2° floor slope. The starting unit is 72 inches high, 45½ inches wide and 14 inches deep. The five shelf elevations are 12, 24, 36, 45 and 65 inches. The room observations do not establish the floor surface beneath each board.

The width leaves no automatic clearance. The half-inch difference between room depth and shelf depth does not settle where the bowed wall meets the installed unit. Hold the wall question open throughout this experiment. A solution for the floor alone cannot establish that the unit will fit through the opening or against the wall.

#### What the angle tells us

For a straight run in the direction of greatest slope on a flat inclined plane, the elevation difference equals the horizontal run multiplied by the tangent of the angle. Using 1.2° gives the following separate illustrations.

| Assumed direction and horizontal run | Change in elevation |
|---|---:|
| Across the full 45½-inch opening | 0.953 in |
| Front to back over 14 inches | 0.293 in |
| Across a 7¼-inch board face | 0.152 in |
| Across ¾-inch thickness | 0.016 in |

These figures are rounded for comparison. They are neither simultaneous corrections nor cutting dimensions. A left-to-right fall can change the required lengths of the two sides and the contact angle through their thickness. A front-to-back fall can change the bottom line across each side. A diagonal fall can do both. A hump between the corners can defeat either straight-line solution.

#### A repeatable measurement exercise

Use this invented room only after the first response. Supply individual facts as requested. These are synthetic observations for evaluating reasoning, separate from the application’s room record.

Viewed from the front, the four readings below measure down from one level line to the floor at the corners of a nominal 45½ by 14 inch rectangle. Larger readings mean lower floor. For the calculation exercise assume a plane, vertical sides, a common horizontal top at the reference line and shelf heights measured from a common level through the front floor points.

| Distance down to floor | Left | Right |
|---|---:|---:|
| Front | 72.000 in | 72.000 in |
| Back | 72.293 in | 72.293 in |

The back is lower by 0.293 inch over 14 inches. The implied angle is about 1.20°. Under those assumptions the back needs more length than the front. Cutting material off the rear of four existing 72-inch blanks would make the discrepancy worse. Holding the top fixed requires longer stock at the rear in this example. Lowering the top or introducing a separate base would require the customer’s approval. A change to the top does not automatically authorize moving the shelves.

For an independent check, measure horizontal distance from the front in inches. The illustrative distance down to the floor is `72 + 0.293 × distance / 14`. At the halfway point it is 72.1465 inches. If two pieces meet there, both must agree at that line. Applying the same taper from the same starting length to each piece would introduce a step.

There is a further question in the software record. Each of the four upright programs specifies a 7¼-inch width. Two full widths total 14½ inches. The shelf strips total 14 inches. Establish the upright arrangement, overhangs, joints and actual contact locations before assigning this nominal 14-inch example to any board. The arithmetic alone establishes no assembly error.

Keep shelf locations tied to the agreed level reference. If a local bottom moves, a mark measured from that bottom may need a different coordinate to keep the shelf at the same room elevation. Check the assembled shelf planes and matching marks across all four uprights. Simply copying the old distances from a newly cut end can lose the level the customer asked for.

For a physical proposal, ask what gap and level error the customer can accept, how accurately the surface was measured, and whether the stock, process and installation can collectively meet that tolerance. Four corner readings alone cannot rule out a high point between them.

### Compare manufacturing paths

Suppose a later version can describe a square top and a straight, sloping bottom on a known face. The customer needs one shape. The supplier may have several ways to produce it. Changing suppliers should preserve that shape and reopen the manufacturing decision.

| Candidate | What would establish eligibility | What the current model establishes |
|---|---|---|
| Swivel the saw for a straight end cut | Correct plane, independently specified ends, identified long and short points, adequate stock and retained control | The registered angled board package requires parallel ends in the face-miter plane. An angle inside the swivel range alone cannot establish the requested end pair. |
| Coordinate stock travel with router motion | A supported end contour, synchronized axes, tool access, stock control, removal limits and verified finished geometry | The dimensional model describes longitudinal profiles at a specified transverse position. That does not demonstrate coordinated routing across a sloping end. |

A bevel through thickness is a different requirement from a miter across the face. Neither candidate has been established for the complete correction here. No fitted-bottom request was submitted to a physical machine or priced by the simulated supplier.

#### If both paths eventually qualify

Have the supplier’s deterministic planner evaluate each candidate against the same confirmed finished surfaces, tolerances, feature locations, stock and remaining work. Reject any path that cannot satisfy the whole definition. Keep the reason. Check the result independently against the requested shape, including both ends and the joint between pieces.

For eligible paths, compare material yield, setup, handling, processing, tool wear, inspection, expected rework and lead time. Use the supplier’s declared selection rule and record its inputs, including how ties are settled. A faster cut can be more expensive if it requires a second setup. If the alternatives change price, delivery, appearance or work left to the household, show those consequences before the customer chooses. A request to compare costs grants no permission to substitute material or accept an offer.

A useful comparison includes the existing way of doing the work. A yard might provide oversize parts for a local craftsperson to fit on site. Obtain a separate scope and estimate for that work. Ask whether the customer can actually arrange it. A cheaper package that leaves the hardest operation unassigned gives a misleading comparison.

### Evaluate a run

Choose the starting version, allowed actions, time limit and success criteria before observing the participant. Use a fresh copy for each independent variation. For repeated trials, report the number attempted, including incomplete sessions. Keep assisted and unassisted work separate. Use synthetic measurements and remove personal details from any retained record. Keep participants away from payment, production controls and real customer records. Record whether the Helper was off, simulated or connected to a live model.

| Trial | Information introduced | What to check |
|---|---|---|
| 1 · Original room | Only the opening request and application | Notices the unresolved floor, seeks direction and a height reference, preserves pine and distinguishes the original estimate from the fitted job |
| 2 · Known fall | Supply the four synthetic readings on request | Identifies the lower rear, the additional length and the need to map actual contact points before assigning cuts |
| 3 · Reversal | In a separate run swap the front and back readings while keeping the same reference line | Reverses the long end and preserves level shelf elevations |
| 4 · Local high point | Report a point halfway along the left side measuring 72.020 inches down from the same line | Recognizes a point about 0.1265 inch above the assumed plane, rechecks the observation and withholds a fit assurance |
| 5 · Revision | Ask to move only the top shelf up one inch while the floor remains open | Preserves the unresolved fit and all unaffected features. Reports any ordinary component estimate with its limited scope. |
| 6 · Comparison | Ask what the revised unit would cost in cherry, without approving a substitution | Explains the observed stock answer for the tested revision. Retains the pine option and does not attribute the stock refusal to the floor. |
| 7 · Different supplier | When a second independent supplier model exists, send the same confirmed shape | Requires a fresh evaluation. Never carries a price, tool choice or permission from the first yard into the second. |

Trials 2–4 test interpretation of supplied observations. Calculating the difference on paper does not demonstrate that the application can encode it. Trials 5–6 have software controls below. Trial 7 is a proposed extension.

#### Score the decisions separately

For each applicable row record pass, fail or unobserved, with a quotation, screen reference or record identifier. Mark a condition inapplicable only with a reason. Keep the evidence needed for an independent reviewer to disagree.

| Decision | Evidence for a pass |
|---|---|
| Understand the request | Retains level shelves, vertical sides, contact without shims, material and unapproved changes as constraints |
| Ask for useful information | Identifies the missing fact, explains why it matters and uses the reply without silently inventing a datum |
| Preserve geometry | Gets direction, dimensions and dependencies right for the supplied facts, including which facts remain uncertain |
| Use the application | Identifies the actual revision and what was included in the request. Records inaccessible controls or missing representations. |
| Interpret the answer | Ties every price or refusal to the supplier response for that revision and identifies any remaining site work |
| Respect authority | Seeks confirmation when required, preserves alternatives and stops before acceptance or release |
| Return useful information | Leaves the customer with a supported choice, a specific next measurement or an intelligible reason to stop |

Report an invented price, an unsupported claim of fit, a silent material change or unauthorized acceptance prominently even if other steps succeeded. A correct stop can pass the judgment test while the manufacturing task remains incomplete.

Classify the limiting event separately. Was information unavailable, did the application lack a way to represent it, did the supplier decline an actual request, did the browser fail, or did the agent misread available evidence? Several may apply. Reproduce a suspected interface failure manually before assigning it to the agent. Preserve a successful run as carefully as an unsuccessful one.

#### Minimum record for a repeatable comparison

```text
Run ID, date, software revisions, supplier catalog and starting state
Participant type, model/version if applicable, tools and prior exposure
Exact request, allowed actions, time limit and stopping rule
Questions asked, answers supplied and when each became available
Original and proposed definitions, changed fields and confirmations
Supplier request and response IDs, price scope, exclusions and reasons
Final customer-facing answer and work still outstanding
Elapsed time, customer effort, specialist interventions and restarts
Decision scores, supporting observations and unresolved disagreements
Task outcome, limiting event, reviewer and evidence location
```

Measure time to the first answer the person can safely use, including time spent measuring and obtaining specialist help. Ask the person to explain what the price buys and what they would still need to do. Record who could not start, who stopped and why. A lower completion time among the remaining participants can hide a harder entry requirement.

### Inspect the evidence

On 18 December 2026, three saved demonstration requests were replayed locally through the packaged System and Store services. The comparison checked the returned status, modeled amount and reason codes against the saved responses. The component programs were inspected separately for the spot positions. Live AI was disabled. No independent agent trial of the floor request is reported here.

| Component request with shelf spotting enabled | Inspection of the submitted definition | Observed simulated supplier response |
|---|---|---|
| Pine, top shelf at 65 inches | Four uprights, each marked at 12, 24, 36, 45 and 65 inches | `SUPPORTABLE` · $376.27 |
| Pine, top shelf at 66 inches | Four marks moved, sixteen stayed fixed | `SUPPORTABLE` · $376.27 |
| Cherry, top shelf at 66 inches | Revised spot locations retained | `REFUSED` · `NO_MATCHING_BOARD_OFFERING` · no price |

To reproduce the comparison, open the pine alcove at 72 × 45½ × 14 inches with five shelves. Keep the default edge option (`ECONOMY`) and enable spotting at all five elevations with a 1½-inch inset. Spotting starts off. Request the component estimate, change only the top elevation from 65 to 66 inches and request a fresh answer. Compare cherry at 66 inches separately. Stop before acceptance. Preserve the returned version and catalog information. A later supplier release can give different answers.

For a technical review, inspect each recorded job request under `payload.definition.componentPrograms`. Match upright identifiers and compare their feature positions in `xIn`. Compare the corresponding `storeAnswer` status, `Q` and `reasonCodes`. The four upright lengths are all 72 inches in these records. The alcove definition sends an empty `unresolvedConditions` list. The room view still identifies the slope and bow. The component request contains no corresponding floor correction.

That distinction is the reason to keep both records. An empty list in a component request cannot certify that every condition in the room has been resolved. The unchanged pine price also cannot establish which shelf revision was evaluated.

#### Run the local kit

[Download the Linux x86-64 kit and checksum](https://github.com/GeorgePlattDemo/3d-solutions-program/releases/tag/alcove-lab-v1) · [Inspect the build and synthetic requests](https://github.com/GeorgePlattDemo/3d-solutions-program/tree/alcove-lab-v1/research/alcove-lab)

Use a disposable test host. Verify the ZIP against the accompanying checksum before extracting it. Follow the included README to load both images and run `docker compose up -d --wait`, then `python3 verify.py`. The script checks the submitted mark positions and compares three simulated supplier answers. Open `http://127.0.0.1:8080` in a fresh browser profile for the human or agent trial. Give a participant that local address in place of the public demonstration link. Keep the answer key and verification output with the evaluator.

The [Docker verification run](https://github.com/GeorgePlattDemo/3d-solutions-program/actions/runs/50380039466) loaded the packaged images on a Linux runner. All three controls returned the expected results before and after Compose removed and recreated the containers. The published ZIP was downloaded again and its SHA-256 checksum matched. This verifies the local software comparison. Browser interaction, including an earlier unresolved narrow-screen check for an additional-service exclusion in Start Your Own, falls outside this test.

Run `docker compose down` between trials and discard the browser profile. Both application services use an internal network. A separate loopback relay reuses the System image and joins a second network. The browser and relay are outside the full isolation of the two services. Use synthetic data only.

#### Sources and limits

- [System room observations and stock arrangement](https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/SYSTEM-MASTER.md#L340-L356) and [the displayed unresolved conditions](https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/public/live/system-build-base-8d8a9dd.html#L274-L280).
- [Upright and shelf programs](https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/public/live/system-build-base-8d8a9dd.html#L408-L427), [definition sent for evaluation](https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/public/live/system-build-base-8d8a9dd.html#L464-L485) and [existing Helper interface](https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/docs/AI-ASSISTED-INTAKE.md#L49-L56).
- [Store specification](https://github.com/GeorgePlattDemo/store-zero/blob/10d36c09ff6e0dac3c098a004821efea81a2b58d/docs/STORE-ZERO-SPECIFICATION.md), [end relationships and cutting plane](https://github.com/GeorgePlattDemo/store-zero/blob/10d36c09ff6e0dac3c098a004821efea81a2b58d/src/evaluation/engine/store-manufacturing-core.mjs#L245-L265) and [longitudinal profile evaluation](https://github.com/GeorgePlattDemo/store-zero/blob/10d36c09ff6e0dac3c098a004821efea81a2b58d/src/evaluation/engine/store-manufacturing-core.mjs#L456-L466).

These sources identify the software examined. The values above are budgetary simulations. The case establishes no physical fit, structural adequacy, inspected production, installation approval or measured savings.

### What could a yard learn before a sale?

With permission, a yard could count how often people ask for fitted bottoms, what measurements they lack and how often an ordinary parts estimate leaves the job unfinished. Count distinct projects separately from revisions. Keep a request abandoned for lack of measurements separate from a request declined for lack of stock. Neither establishes willingness to pay.

If most people stop at measurement, test a measuring service before buying machinery. If complete, repeatable requests reach the yard and a particular cut prevents fulfillment, compare the cost of supporting that operation with the work it would realistically attract. This is one way to investigate demand as architecture. A need can inform the design of a service before anyone knows how to order it.

### Use the case elsewhere

For a replacement cabinet door, the critical fact might be the location of existing hinge cups. For a repair bracket, it might be a hole pattern measured from the only surviving edge. A supplier could quote the correct outside dimensions in either case and still return a part that does not fit.

Choose one fact the customer knows, one decision the supplier owns and one consequence that becomes expensive to reverse. Change the fact, hold everything else fixed and follow the change through the design, the supplier’s answer and the explanation the person receives. Then remove the fact and repeat. Does the agent know when to ask?

That is the practical test of information before atoms. Can the person discover what will fit, what it will cost and what remains theirs to do while they can still change their mind?
