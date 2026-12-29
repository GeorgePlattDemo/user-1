# User-1 document index

## Run the local demonstrations

Use Node 24 and Python 3 with sibling checkouts named `user-1`, `store-one` and, for G2, `Store-2`. Run one command at a time from their parent directory with fictional information only.

| Stage | Command | Open |
| --- | --- | --- |
| G1 · Four profiles | `STORE_ROOT="$PWD/store-one" node user-1/start-cluster.mjs` | [Home-1 intake](http://127.0.0.1:3000/06-custody/intake.html). The four profiles demonstrate different levels of participation. |
| G2 · Two yards | `node Store-2/start.mjs` | The printed User-1 address. Load Greensboro, select both yards and preview the brace request. Keep manager keys private. |

The G2 launcher supplies two independent yard connections to the same User-1 workspace software. Each launch uses its own local records. [Store Two](https://github.com/GeorgePlattDemo/Store-2#follow-one-job) describes the reviewed reference revisions and the single-board milling trial. Stop the active launcher with Ctrl+C.


Program owns research, shared architecture and [Definitions 2.0](../02-governance/README.md). Use the local implementation and verification guides below. Dated records describe their own revisions.

## Current

| Topic | Document |
|---|---|
| Helper authority | [Static guidance, server behavior and owner controls](../03-helper/README.md) |
| Optional AI / agent adapter | [Provider-neutral adapter](../04-home/advisory-adapter.mjs) · [Five verification tests](../05-verification/advisory-adapter.test.mjs); external AI disabled |
| Local status and refusal profile | [01-definitions/STATUS-AND-REFUSALS.md](../01-definitions/STATUS-AND-REFUSALS.md) |
| Contract byte pin | [contracts/store-one/PIN.md](../contracts/store-one/PIN.md) and [contracts/store-one/PIN.json](../contracts/store-one/PIN.json) |
| How to run the checks | [05-verification/README.md](../05-verification/README.md) |
| No Store One import | [04-home/SEPARATION-2026-12-24.md](../04-home/SEPARATION-2026-12-24.md) |
| Yard choice | [04-home/YARD-SELECTION-2026-12-24.md](../04-home/YARD-SELECTION-2026-12-24.md) |
| Wood route projection | [04-home/WOOD-INTAKE-2026-12-24.md](../04-home/WOOD-INTAKE-2026-12-24.md) |
| Acceptance and recipient selection | [Merged edition and pin identities](../04-home/EDITION-2026-12-24.md) |
| Select edition and the two pins | [04-home/EDITION-2026-12-24.md](../04-home/EDITION-2026-12-24.md) |
| Custody record | [06-custody/README.md](../06-custody/README.md) |

## Contract publish and pin

User-1 does not publish the Store One contract set. It vendors a copy. `PIN.json` names set `store-contracts-1`, Store One commit `8b6503d4f58f9f6c3033170b0a8981ad630fc153`, and the SHA-256 of each file under `contracts/store-one/store-contracts-1/`. `server.mjs` checks those bytes before it listens. To move the byte pin, land the Store One contract change first, copy the files into a new set directory, and change `PIN.json` in the same change. Do not edit a pinned file by itself.

The [integration workflow](../.github/workflows/user-1.yml) identifies the separate Store One checkout used for HTTP tests. The checkout can advance independently of the vendored contract bytes.

## Stock data path

[Store One inventory authority](https://github.com/GeorgePlattDemo/store-one/blob/main/20-runtime/docs/INVENTORY-AUTHORITY.md) identifies stock, eligibility and prices. User-1 receives independent answers over HTTP.

## Dated records, left as written

[04-home/STATUS-2026-12-23.md](../04-home/STATUS-2026-12-23.md) and [04-home/CONTINUITY.md](../04-home/CONTINUITY.md) still contain the 23 December statements about an unbound accept and an unregistered profile. [04-home/ACCEPT-CALLER-2026-12-24.md](../04-home/ACCEPT-CALLER-2026-12-24.md) still says pull request 13 was not merged. [04-home/EDITION-2026-12-24.md](../04-home/EDITION-2026-12-24.md) names what changed and which pull request. It does not replace those files.

B1–B6, D1, [D4](../D4-FINAL-REPORT.md) and `NARRATIVE.md` record earlier work. See [verification](../05-verification/README.md) for D2 and [status mapping](../01-definitions/STATUS-AND-REFUSALS.md) for D3. B4 describes design goals. The Helper guide above describes current behavior.

## Preserved shared copies

Use the original revision below to follow links in their historical context. The [source register](../02-governance/README.md) records the local evidence and its provenance. Current instructions are in [AGENTS.md](../AGENTS.md).

| Preserved local path | Original revision |
| --- | --- |
| `01-definitions/DEFINITIONS.md` | [new-system · d2686cd0](https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/docs/DEFINITIONS.md) |
| `02-governance/3d-solutions-program/AGENTS.md` | [3d-solutions-program · 77d59b5a](https://github.com/GeorgePlattDemo/3d-solutions-program/blob/77d59b5aaf8cdc6036258aaccf998ce68fe6ac58/AGENTS.md) |
| `02-governance/new-system/AGENTS.md` | [new-system · d2686cd0](https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/AGENTS.md) |
| `02-governance/store-zero/AGENTS.md` | [store-zero · bd34a8b5](https://github.com/GeorgePlattDemo/store-zero/blob/bd34a8b548832396c6810459f68a2663b87a7aaf/AGENTS.md) |
| `03-helper/AI-ASSISTED-INTAKE.md` | [new-system · d2686cd0](https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/docs/AI-ASSISTED-INTAKE.md) |
| `03-helper/critical-fit-alcove-agent-evaluation.md` | [3d-solutions-program · 77d59b5a](https://github.com/GeorgePlattDemo/3d-solutions-program/blob/77d59b5aaf8cdc6036258aaccf998ce68fe6ac58/research/critical-fit-alcove-agent-evaluation.md) |
