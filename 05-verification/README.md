# Reproduce the local checks

Run from the root. The snapshot tests require exact Git bytes with LF endings.

```sh
node --test 05-verification/check.mjs
python3 05-verification/browser.py
```

Use Node 22 or Node 24. CI runs both. The optional browser check requires Python with Playwright and its Chromium installation, or set CHROMIUM to a compatible executable path. It serves only on loopback in a fresh browser context. It exercises owner input, conflicts, sharing preference reversal, project promotion, checkpoint, export, invalid import, restoration, mobile width and absence of outbound requests. It checks the library link without visiting the remote service.

The workflow `.github/workflows/user-1.yml` runs `npm test` and a startup check with no Store One checkout. A second job checks out Store One commit `b2a26b65aae947db7042a93bb220bc555f8c742d` and runs the integration scripts over HTTP, with `STORE_ROOT` set. It does not run the browser checks. These checks do not establish account isolation, professional verification, authentic records, live assistant behavior, remote System availability or supplier authorization.

The checks also pin the complete custody note, exercise v1 conversion, reject invalid design references, open all five activity panels and verify that a stale design warning survives export and restore without appearing in a different project's panel.

The same browser run opens the separate Review-style intake at 390 pixels, exercises three simulated reports, changes an opening method, checks private defaults and six guidance prompts, activates one of four rows, saves a research note and checks the example export. It compares the original local record before and after the example byte for byte.

## Home-1 Windows • offline Store One exercise

Serve the repository on loopback with Python's HTTP server. From the Home-1 example open the matrix, activate Windows and open Design or Quote / Shop. The pilot is isolated from owner notes, personal data and export. It resets on reload. The fictional sample assumes vinyl inserts. Selecting a different method or frame in intake suppresses the sample budget.

Compare the 14 openings. Binder page 47 and its amendment disagree at W-014. A trim span is a separate measurement basis. Change any selection and check that a mismatched Store budget disappears. Restore the three, try bedroom-only glass, simulate the field return and review the revised pair. W-014 remains unresolved. The earlier budget retains the single visit charge. No installer has accepted work. The exercise has no live AI, System route, trade connection or order path.

```sh
node --test 05-verification/*.mjs
python3 05-verification/browser.py
python3 05-verification/window-browser.py
cmp 04-home/window-pilot.json ../store-one/20-runtime/examples/window-pilot.json
```

Only the last command needs a sibling Store One checkout with the matching increment. To reproduce the answers, run the Store One generator described in that checkout at `../store-one/20-runtime/docs/SPECIALTY-MANUFACTURER.md`. The browser checks SHA-256 of the exact local snapshot on localhost or HTTPS. It never computes prices. If the snapshot changes, review it against its Store source before changing the expected digest. A digest confirms a byte match only.

## Local HTTP exercise with Store One

Use both main checkouts. The following two processes have no build-time dependency on each other.

1. In Store One, from 20-runtime run `node system/window-http.mjs` with Node 22 or Node 24.
2. In User-1 run `python3 -m http.server 8091 --bind 127.0.0.1`.
3. Open http://127.0.0.1:8091/04-home/example.html and activate Windows in the project table.
   Open Design or Quote / Shop. Inspect the request preview and send the fictional sample.
   Try different openings and glass allocations. Only the original three have a simulated field return.
4. Simulate that return. Review the pair and send again. Check the earlier visit line and
   the separate W-014 hold. A change of Store basis requires a fresh, explicit request.
   A failed exchange clears the current price. Restart the exercise for a new baseline.

Only this exact loopback origin enables requests to the Store One consumer on port 8092.
Other static origins retain the offline exercise. For the hosted server see Project One hosting below. No automatic fallback, owner record transfer,
live model, provider verification, production System route or ordering is enabled.
The optional Helper gives local guidance. Both paths use the same request and receipt checks.

For automation leave only the Store process running. Run `python3 05-verification/window-http.py`
from User-1. The test starts its own browser-facing server on port 8091.

## Project One hosting

Run node server.mjs with PORT, the exact HTTPS PUBLIC_ORIGIN without a trailing slash,
and the private WINDOW_TOKEN shared with Store One. The server enables same-origin
requests only on the hosted page. It serves an explicit asset list, validates the sample,
and sends the budget request to store-one.railway.internal on port 8080. There is no
fallback to snapshots or Project Zero on error. The library stays local. The standalone
tools remain in the separate System demonstration. Static files served without this
server retain the offline and loopback modes described above.

When changing origins, export the local record from the original site before retiring it.
Import it on the new site only after reviewing the replacement prompt. Browser storage
does not follow a domain change.

## Campaign coverage

| Requirement | Evidence and remaining checks |
|---|---|
| Reject incomplete provenance | [Wood integration](integration/wood-e2e.mjs) removes confidence and expects `UNRESOLVED` with `PROVENANCE_INCOMPLETE`. Check absent provenance separately. |
| Preserve conflicting measurements | [Browser](browser.py) checks the conflict display. Export and reimport must retain both values and conflict status. Round trip unverified. |
| Verify all seven status transitions | [Status profile](../01-definitions/STATUS-AND-REFUSALS.md) lists the labels. Mapping and transition coverage remain open. |
| Require recorded agreement before accepting a partial offer | [Scope](integration/scope-e2e.mjs) and [HTTP](integration/wood-http.mjs) exercise partial offers. Verify persistent agreement separately. |
| Export complete brace and alcove packages | Full [B6](../B6-WORK-PACKAGE-EXPORT.md) field coverage remains unverified. |

Original test gaps and campaign limits are preserved in [D2-TESTS.md](https://github.com/GeorgePlattDemo/user-1/blob/a84e2ad2cb2aeb87593d8e80f052aa1b70f68d1c/D2-TESTS.md).
