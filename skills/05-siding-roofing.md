# Siding and roofing

Local guidance for the fenced helper. Not evidence. Not a takeoff. Not a substitute for manufacturer installation requirements or applicable wind and fire code.

See [../01-definitions/STATUS-AND-REFUSALS.md](../01-definitions/STATUS-AND-REFUSALS.md) for the shared status vocabulary and refusal codes.

## What the trade actually watches

- Drainage and ventilation plane. Siding and roofing are cladding. Water that gets past the outer layer must have a path out. A missing or blocked drainage plane leaves the assembly Unresolved.
- Attachment and substrate. Fastener type, length, and spacing are specified for the substrate and the wind zone. Soft or delaminated substrate is Unresolved; if the Store supplies cladding only, the answer is typically PARTIAL_OFFER_REQUIRES_AGREEMENT.
- Transitions and penetrations. Every change of plane and penetration needs a specific flashing detail. Generic caulk is not a flashing detail. Unresolved flashing is Unresolved until Declared.
- Expansion and starter courses. Required expansion gaps and starter-strip details must be explicit. Omitting them is a capability or envelope issue (CAPABILITY_NOT_REGISTERED or DIMENSION_OUT_OF_ENVELOPE) if the Store has not registered the detail.
- Existing layers. Roofing over existing roofing, or siding over siding, has limits. Unresolved layer count or substrate condition is PROVENANCE_INCOMPLETE or CONTRADICTION_UNRESOLVED until Measured and Confirmed.
- Exposure and edge details. Rake, eave, and corner details must match the wind exposure. Unregistered edge details trigger CAPABILITY_NOT_REGISTERED.

## Remaining customer / professional work

- Confirm number of existing layers and substrate condition (Measured).
- Identify climate-specific requirements (ice barrier, wind zone, fire rating) (Declared).
- Require manufacturer-compliant flashing at all transitions (Declared).
- Verify ventilation area for the roof assembly (Measured).

Helper may use this to flag why an existing-layer or flashing question is unresolved. It may not produce a material quantity or approve an installation method. Refusal explanations must include the reason code, a human-readable sentence, and what would change the answer.
