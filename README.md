# Rinsejoin

A customer files agreed care terms and reported damage. The named operator supplies its actual process log and an exception statement. GenLayer distinguishes a material deviation, a covered exception and an admission of causation. A complaint alone cannot establish eligibility under the stated rule.

Every conclusive observation must quote both the terms and the process log. The contract checks that the excerpts occur in the respective sources. Different valid excerpts are equivalent when they imply the same disposition and credit. A breach without established causation cannot award credit. Only the claimant can redeem a compensable decision, once per record. The credits view exposes the cumulative number redeemed.

Credits are demonstration units with no monetary value. The contract does not authenticate external documents or prevent colluding parties from opening multiple records. An operator who does not answer leaves the claim pending. Never submit private customer data.

## StudioNet 61999

[Contract 0x3c3Bf5E7681F49748b313A86AA87F60AcD432d15](https://explorer-studio.genlayer.com/address/0x3c3Bf5E7681F49748b313A86AA87F60AcD432d15) · [Source](contract.py) · [Receipts and final states](evidence.json) · [Inputs](cases.json)

| Transaction | Outcome |
| --- | --- |
| [deploy](https://explorer-studio.genlayer.com/tx/0xf55abfdfa6e69b016a2f77c7be310e5ed530c6820fb841b1c43ab5e47c5dc79b) | Deploy |
| [open0](https://explorer-studio.genlayer.com/tx/0xb4f7f16f6bfcb9c0550f473626b64900f9e312cb36ecfbaa82dbdbd39b080cd9) | Register first case |
| [review0](https://explorer-studio.genlayer.com/tx/0xf95d2cfc40c11584284667afbabe85fb2a6a1f21a4fd74caf31fb0f3813d6f70) | COMPENSABLE |
| [act0](https://explorer-studio.genlayer.com/tx/0xe9a44da93b4fc8a491d87d6856fd4fae586ebba656de5ae5ab3a104d33bcab03) | CREDIT_USED |
| [open1](https://explorer-studio.genlayer.com/tx/0x6167248c915c6856269a744e621d664c25f5eed456f7d434080c2c4785835723) | Register second case |
| [review1](https://explorer-studio.genlayer.com/tx/0xbcb8f405e9ca9cf2b21c2b44f29fcf8705e27f9e51cc2257e65e13186131fb09) | COMPLIANT |
| [act1](https://explorer-studio.genlayer.com/tx/0x09925f61e35b65c39632ca6bfe6ff51c1a1ab1405d41c10b8a69968c6f4818bc) | Expected rejection · CLOSED |
| [wrongRole](https://explorer-studio.genlayer.com/tx/0x652b91344c826b84bebd6d873ba124d00e801843838f9f9b38cb387198408bf9) | Expected rejection · PEER |

The first signer calls `file_claim(tag, peer, payload)`. The key combines the lowercase signer address, a slash and the tag. The invited signer calls `answer_claim(key, payload)`. Both payloads are JSON arrays of strings, up to 400 characters per line. Only an approved decision enables `redeem_credit(key)`. Query `record(key)` for the public inputs and result.

Each validator reruns the prompt and compares the serialized, normalized business decision. A different decision rejects the proposal. Agreement on an inconclusive observation produces REVIEW and prevents activation. Invalid model output may fail execution. Without this step the parties would have to agree on an outside interpreter or supply preclassified facts. Wallet signatures establish who submitted each account of events. They cannot guarantee truth or rule out prompt manipulation.

## Reproduce

Use Node 24, Python 3.12 and genvm-lint.

```sh
npm ci
npm test
npm audit
genvm-lint check contract.py --json
npm run verify
```

Local tests inject observations to isolate equivalence and state transitions. Verification is read-only. It checks source bytes, transaction senders, call arguments, normal consensus, validator votes for both reviews, expected errors and finalized state. The runner is pinned to the deployed version. [Lint report](lint.json) includes a newer-runner notice.

For a separate deployment use a fresh checkout and move evidence.json aside. Set SIGNER and PEER to distinct disposable StudioNet private keys outside the repository. Run `node live.js --deploy` only when intending to write. Preserve the evidence file and both signers for recovery.

[Earlier source, receipts and instructions](https://github.com/gqzy1/rinsejoin-genlayer/tree/07e31cd0e534821439a5c239483936a72477a885) · [Earlier deployment](v1/evidence.json)
