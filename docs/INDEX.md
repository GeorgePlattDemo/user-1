# User-1 document index

Program owns research, shared architecture and [Definitions 2.0](../02-governance/README.md). Use the local implementation and verification guides below. Dated records describe their own revisions.

## Current

| Topic | Document |
|---|---|
| Helper authority | [Static guidance, server behavior and owner controls](../03-helper/README.md) |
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

The integration job is a different pin. It checks Store One out at `ce46279b86621c7f1d3169540c15625c6c1236c1` and runs the HTTP scripts. That commit is not the contract-byte commit. Both are current on purpose.

## Stock data path

[Store One inventory authority](https://github.com/GeorgePlattDemo/store-one/blob/main/20-runtime/docs/INVENTORY-AUTHORITY.md) identifies stock, eligibility and prices. User-1 receives independent answers over HTTP.

## Dated records, left as written

[04-home/STATUS-2026-12-23.md](../04-home/STATUS-2026-12-23.md) and [04-home/CONTINUITY.md](../04-home/CONTINUITY.md) still contain the 23 December statements about an unbound accept and an unregistered profile. [04-home/ACCEPT-CALLER-2026-12-24.md](../04-home/ACCEPT-CALLER-2026-12-24.md) still says pull request 13 was not merged. [04-home/EDITION-2026-12-24.md](../04-home/EDITION-2026-12-24.md) names what changed and which pull request. It does not replace those files.

B1–B6, D1, [D4](../D4-FINAL-REPORT.md) and `NARRATIVE.md` record earlier work. See [verification](../05-verification/README.md) for D2 and [status mapping](../01-definitions/STATUS-AND-REFUSALS.md) for D3. B4 describes design goals. The Helper guide above describes current behavior.

## Preserved shared copies

These files match the Store One origin copies byte for byte and remain pinned, not new definition or governance authorities. The System definitions snapshot preserves the predecessor vocabulary under Definitions 2.0. Copied AGENTS and helper guidance remain historical records. Links inside them still name `SYSTEM-MASTER.md`, `src/system/`, and other program paths that are not in this repository. See the [source register](../02-governance/README.md) for their exact identities.

| This repository | Store One |
|---|---|
| [01-definitions/DEFINITIONS.md](../01-definitions/DEFINITIONS.md) | `01-definitions/DEFINITIONS.md` |
| [02-governance/3d-solutions-program/AGENTS.md](../02-governance/3d-solutions-program/AGENTS.md) | `02-governance/01-3d-solutions-program/AGENTS.md` |
| [02-governance/new-system/AGENTS.md](../02-governance/new-system/AGENTS.md) | `02-governance/02-new-system/AGENTS.md` |
| [02-governance/store-zero/AGENTS.md](../02-governance/store-zero/AGENTS.md) | `02-governance/03-store-zero/AGENTS.md` |
| [03-helper/AI-ASSISTED-INTAKE.md](../03-helper/AI-ASSISTED-INTAKE.md) | `03-specifications/AI-ASSISTED-INTAKE.md` |
