# Rinsejoin

A shared laundry desk can audit a proposed combined load before accepting it. Each instruction maps to a set of allowed methods. Intersecting those sets gives the common options. Empty intersections produce pairwise witnesses. Grouping by hand, dry and machine at 30 yields the minimum number of loads because these three families are disjoint and every supported machine item permits 30. Only a single feasible load can be sealed. This limited model excludes dyes, fabrics, spin speed and real label authenticity. Use the original labels for actual care.

## Protocol

Interpret each garment care instruction. H hand wash only, C machine cold maximum 30 C, W machine warm maximum 40 C, D dry clean only. Other constraints or unclear means ?.

Call `batch(tag, payload)` with a unique alphanumeric tag (1–32 characters) and a JSON-encoded array of strings. Use 2–6 entries, each nonblank and at most 200 characters, total payload at most 2000. See [examples](cases.json). Indices start at zero. Read `record(lowercaseSender + "/" + tag)` at LATEST_FINAL. Empty string means absent. Only the creator can call `seal(key)` once on OPEN. Sealing freezes the decision without executing external actions.

Each validator repeats semantic extraction independently and compares every ordered code with the leader. A different valid code at any position fails equivalence. Invalid lengths or types fail validation. A consensus question mark blocks the record. The deterministic solver derives the proof and status after agreement. Consensus cannot establish whether submissions are truthful. Adversarial text and correlated model mistakes remain risks. No external factual assertion or off-chain service is needed.

## Stable StudioNet 61999

[Contract 0x41B61Da2e94017184D7d6276dbb1c68053bA902A](https://explorer-studio.genlayer.com/address/0x41B61Da2e94017184D7d6276dbb1c68053bA902A) · [Source](contract.py) · [Receipts and final reads](evidence.json) · [GenVM check](lint.json)

SHA-256 `6015ef1efadd938cf6908de55a4616d4dd1bc6ca0f3772e0ec3273681ce517d4`

| Operation | Transaction | Expected outcome |
| --- | --- | --- |
| deploy | [0x70368d25b9…](https://explorer-studio.genlayer.com/tx/0x70368d25b91ae0a5ad8b6b609c6b6617d83eca53f83f0b55aefa2695c622e767) | SUCCESS |
| entry0 | [0x87f4f77d94…](https://explorer-studio.genlayer.com/tx/0x87f4f77d94ec13012f942f03aefabc0c073f0c1b692104087f0a173b402b1726) | SUCCESS → OPEN |
| entry1 | [0x17d40deab8…](https://explorer-studio.genlayer.com/tx/0x17d40deab8da62957a9eebb74b9eda21d44d99f3610a52def1e95a4a8c70f2c1) | SUCCESS → BLOCKED |
| seal | [0x6b60b891fb…](https://explorer-studio.genlayer.com/tx/0x6b60b891fbac435f00028493ab049239890798ea65b313b951634dacd75b5276) | SUCCESS → SEALED |
| duplicate | [0xaf7464d8f9…](https://explorer-studio.genlayer.com/tx/0xaf7464d8f954a889cd745017e8b6f2d5bfff5c2fd2c473c636569b3112c937be) | ERROR / EXISTS |
| blocked | [0xb7f92b37ef…](https://explorer-studio.genlayer.com/tx/0xb7f92b37ef9177416bb1cc513ab799802ba0768e2648c42e9eee93549e35b518) | ERROR / CLOSED |

During testing the RPC rejected concurrent submissions with NonceTooLow (expected 5, actual 4), before returning a hash. The deployment driver now serializes writes. Successful writes require FINALIZED, MAJORITY_AGREE, normal execution and SUCCESS. Expected rejections require finalized majority agreement and the precise error. The verifier checks sender, target, calldata, deployed bytes and both final states.

## Reproduce

Use Node 24, Python 3.11+ and the official genvm-lint CLI.

```sh
npm ci
npm test
genvm-lint check contract.py --json
npm run verify
```

Verification is read-only. For a fresh deployment in a separate checkout, move evidence.json aside, supply a disposable StudioNet key through the SIGNER environment variable and run `node live.js --deploy`. Keep the same signer to resume. Never commit credentials. The driver limits fees, checks zero gas price and requests Studio credits when necessary. A replacement deployment needs new evidence. If consensus stalls, inspect the receipt before retrying.
