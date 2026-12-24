# Separation, 24 December 2026

User-1 no longer imports a Store One checkout.

The yard list is [yards.json](yards.json). Quotes go out through [yard-client.mjs](yard-client.mjs) as HTTP `POST /v1/store-answer` and `POST /v1/store-accept`. Answers stay attributed. They are not merged.

The contract copy is `contracts/store-one/store-contracts-1/`. [PIN.json](../contracts/store-one/PIN.json) records contract set `store-contracts-1` and Store One commit `8b6503d4f58f9f6c3033170b0a8981ad630fc153`. `server.mjs` checks those hashes before it listens. The update procedure is [PIN.md](../contracts/store-one/PIN.md).

`npm test` does not start a Store One process. The four-yard comparison, including the 1431-cent brace, is `05-verification/integration/cluster-http.mjs`. It runs only when `STORE_ROOT` points at a Store One checkout, and it starts that checkout as separate processes.

Land Store One pull request 17 first. This repository's pin names that commit. The wire shape did not change.
