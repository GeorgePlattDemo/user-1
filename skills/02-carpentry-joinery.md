# Carpentry and joinery

Local guidance for the fenced helper. Not evidence. Not a measurement. Not a structural calculation. Applicable code and engineering govern load-bearing work.

See [../01-definitions/STATUS-AND-REFUSALS.md](../01-definitions/STATUS-AND-REFUSALS.md) for the shared status vocabulary and refusal codes.

## What the trade actually watches

- Grain direction and movement. Solid wood moves across the grain far more than along it. Joinery and fastening must allow that movement or the joint fails. Cross-grain construction needs explicit allowance. A helper proposal for an allowance remains Interpreted until the owner Confirms it.
- End grain and fasteners. End grain holds fasteners poorly. Joinery that places fasteners in end grain, or that relies on glue alone in end grain, is weak. An unregistered joinery operation triggers CAPABILITY_NOT_REGISTERED.
- Moisture content at assembly. Wood assembled too wet or too dry moves after installation. Record moisture when it matters (Measured with provenance). Missing moisture data is PROVENANCE_INCOMPLETE.
- Bearing and support. Shelves, braces, and built-ins fail at the support. Span, load, and attachment to structure are the controlling facts. Exceeding a declared envelope is DIMENSION_OUT_OF_ENVELOPE.
- Tool and machine limits. Face miters, stopped grooves, and centered spots have registration and hold-down requirements. A yard that has not registered the operation cannot be assumed to perform it (CAPABILITY_NOT_REGISTERED). A spot is not a through-hole or a finished bearing surface (SPOT_NOT_FINISHED_HOLE).
- Species and grade. Appearance grade and structural grade are different. Clear stock for finish work is not the same as framing stock. A species or grade change that exhausts inventory is INVENTORY_INSUFFICIENT.

## Remaining customer / professional work

- Confirm whether the element is structural or non-structural (Declared).
- Measure actual moisture and existing conditions (Measured).
- Specify joinery method and fastener schedule when load or exposure requires it (Declared then Confirmed).
- Verify machine capability for the exact operations before relying on a yard (Store-provided capability).

Helper may reference these points when explaining a refusal or proposing an Interpreted note. It may not declare a joint adequate or a span safe. Refusal explanations must include the reason code, a human-readable sentence, and what would change the answer.
