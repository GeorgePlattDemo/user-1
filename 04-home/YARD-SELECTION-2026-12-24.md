# Yard selection, 24 December 2026

Confirm no longer calls every configured yard. Preview takes `targetNodeIds`. It returns those yards, with `nodeId` and `displayName`, and stores the sorted list and a digest of that list with the package revisions. Confirm must send the same ids. A different list is `REVISION_STALE` with `transmitted: false`. A missing, empty, duplicate, or unknown list is `TARGET_YARDS_REQUIRED` with `transmitted: false`. No yard is called.

`nodeList()` is only the directory of known yards. It is not the target list. `fanOutWorkPackage` is called with the named yards only.

Accept is refused with `TARGET_YARD` and `transmitted: false` when the yard was not in that preview. An id that is not selected is no longer `UNKNOWN_NODE`. `UNKNOWN_NODE` remains for a selected id that has no configured base URL.

The Live Greensboro intake panel lists the configured yards as checkboxes. None are checked until the owner checks them. Preview and confirm send those ids. If none are checked, the panel says "Choose at least one yard. Nothing was sent." The helper asks which yards when the instruction names none. It does not fill in every configured yard.

The cluster still asks all four yards by name, and also asks `yard-full` and `yard-cut` alone. The four-yard answers are unchanged: full-cell brace 1431 cents, cut yard `OPERATION_NOT_REGISTERED`, quote-only `ADMIN_HOLD`, service yard `SERVICE_UNSUPPORTED` for the brace.
