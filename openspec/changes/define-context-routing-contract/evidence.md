# Context routing acceptance

The five scenarios below exercise the proposed routes using scoped fixtures. Each expected route was executed explicitly and checked for its required result. Fleet profile adoption and model routing decisions are tracked separately in the [rollout evidence](../verify-unified-context-rollout/evidence.md).

| Scenario | Expected route | Observed result |
| --- | --- | --- |
| Find a caller | Scoped graph query followed by current source | The pinned graph located the JavaScript caller of a TypeScript function. The fresh guard query and stale-source rejection passed, and the caller and import were checked against source. [Graph qualification](../qualify-local-context-tooling/evidence.md). |
| Find a literal | Bounded direct lookup | A native fixed-string ripgrep query returned the exact Unicode literal and its line number. |
| Recover a diagnostic from a substantial log | Context Mode indexing and source-scoped retrieval | Lookup returned the exact planted Unicode diagnostic after indexing the verified full artifact. An out-of-worktree file was rejected. [Local qualification](../qualify-local-context-tooling/evidence.md). |
| Present a routine eligible check | RTK with raw failure diagnostics and recovery | The pinned RTK contract passed all 38 enabled checks with ripgrep and TypeScript enabled. The real workspace typecheck probe preserved pass and failure outcomes. The native search fixture verified the presentation and recovery paths. |
| Apply a machine-consumed patch | Raw bytes | A binary Git patch from `rtk bypass git diff --binary` matched direct Git byte for byte. It passed `git apply --check` and reproduced the exact Unicode text and binary contents in a detached worktree. |

All five fixture routes produced the expected result. This is the local acceptance denominator. Unqualified command forms, structured output, and material diagnostics follow their documented raw routes. [Command capability map](../../../01-operating-system/output-compression.md#command-capability-map).

The canonical-policy suite passed all three checks. The managed-home drift check verified four current local homes against the canonical policy.
