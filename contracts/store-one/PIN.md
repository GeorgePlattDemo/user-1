# Store contract pin

`PIN.json` names contract set `store-contracts-1` and the Store One commit that published it. Each file under `store-contracts-1/` is pinned by the SHA-256 of its exact bytes.

User-1 checks the pin when `server.mjs` loads. A mismatch throws `CONTRACT_PIN_MISMATCH` and the process does not listen. `npm test` fails the same way.

To update the pin:

1. Land the Store One contract change first, including a new `contractSet` in that repository.
2. Copy the changed files into a new directory `contracts/store-one/<contractSet>/`.
3. Put the new set name, the Store One commit, and the new hashes in `PIN.json`.
4. Do not edit a pinned file without changing `PIN.json` in the same change.

This repository does not read a Store One checkout at startup.
