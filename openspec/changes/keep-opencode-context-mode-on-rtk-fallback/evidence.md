# Native fallback verification

A matched Ubuntu test started OpenCode 1.19.5 through the managed DeepSeek launchers from revisions `1a25887e` and `1dd2e4df`. Both used the same pinned Context Mode 2.2.4 bundle, private homes and version-matched dependencies. Both set opt-in RTK with `RTK_DISABLED=1`, supplied the independent permission overlay, and disabled project configuration. The OpenCode services listened on loopback only.

The old launcher's native tool inventory exposed zero Context Mode tools. The fixed launcher exposed exactly `ctx_doctor`, `ctx_index`, `ctx_resume`, `ctx_search` and `ctx_stats`. Neither launcher created an RTK recovery directory. Both services stopped after the inventory check. The provider credential was an inert fixture value, and no inference or registered Paperclip run was requested.

## Installed checkout audit

The Mac checkout fast-forwarded to `0cea88a9`. Its provider routing regression test in `tests/opencode-deepseek-launcher.test.ts` passed (1 test).

The reachable Ubuntu (`0de44b6d`), Legion (`e1c56935`) and OMEN (`e1c56935`) checkouts all have a locally modified `bin/opencode-deepseek.sh` with blob ID `e758f124bf44f5bb7046c398240b05f2b02339e4`. The published launcher's blob ID is `e0832d97b46256dd59ddeaec4f5c6f76a92cd608`. All three lack `control-plane/context-opencode.mjs` in the audited checkout. Updating these checkouts requires reconciling the live launcher edits and identifying their callers before promoting a replacement. The Ubuntu loopback result above verifies the fix in an isolated checkout.

## Installed binary canaries

The staged launcher from `76b2a41b` passed the native tool inventory check on Ubuntu (OpenCode 1.18.35), Legion (1.19.5), and OMEN (1.19.5). Each used its installed OpenCode binary and Context Mode 2.2.4 bundle, a private copy of its version-matched package manifest, lockfile and dependency tree, and its cached model catalog. Each authenticated service listened on a separate loopback port with `EMDASH_RTK_ENABLE=1` and `RTK_DISABLED=1`. Each returned exactly the five expected Context Mode tool IDs. Earlier probes with incomplete dependency state timed out during OpenCode bootstrap. The successful probes shut down and removed their temporary profiles. They used a fixture credential and requested no inference.

The three staged copies are validated for this fallback path. The registered Paperclip workers and existing shared launcher paths have separate promotion and live coverage requirements.

## Fleet synchronization and rollback

The explicit-revision fleet synchronizer retained `ff4008fa54e9eec04e76ede745ce43ea255adf6e` in its standard slots on Ubuntu, Legion and OMEN. Its destination check classified all three active checkouts as `local-work`. A rehearsal on each host used the production exchange implementation and clean temporary copies of both exact revisions. Each promoted the staged revision and restored the original revision through the returned rollback slot. Ubuntu restored `0de44b6d`; Legion and OMEN restored `e1c56935`.

The active Legion and OMEN checkouts each have one edited launcher and seven untracked paths, with zero exact path collisions against the staged revision. Ubuntu has 12 tracked edits, 88 untracked paths and one exact untracked collision at `control-plane/rtk-telemetry-journal.mjs`. The active checkouts stayed in place throughout the rehearsal.

## Native Bash canaries with both adapters enabled

The staged `ff4008fa` launcher configured both adapters, exposed the five native Context Mode tools and allocated one private RTK recovery store on all three hosts. Both direct adapter contract tests passed on each host using its installed RTK executable (six passes, zero skips).

A disposable loopback provider requested a single allowed `rg -nH -- RTK_NATIVE_MARKER sample.txt` through the real OpenCode runtime. Legion and OMEN (OpenCode 1.19.5) each completed one Bash tool call and emitted an RTK `filtered` receipt with 33,092 raw bytes and 1,929 presented bytes. The single recovery artifact per host matched independent ripgrep stdout, SHA-256 `b31ae23581f86d265f561e1fb969a53c9faaed5ced11b5d2fd7f3251f3454a95`. Ubuntu's default OpenCode 1.18.35 exposed the tools but its Context Mode before hook returned `NODE_TOO_OLD` and blocked the Bash call. The host shell resolves Node 24.22.2, so checking PATH alone does not explain the embedded runtime failure. No production inference or Paperclip dispatch occurred.

Ubuntu passed the same native Bash canary with the previously qualified OpenCode 1.19.5 binary pinned through `FLEET_PINNED_OPENCODE_BIN` and its version-matched dependency tree. A durable private copy under `~/.local/share/emdash-opencode-runtime` matched SHA-256 `7df4e4136301f16589b0f30bf91a61380fca5f8ef22dd36570f5ebe1d4ec802c`. Matched loopback runs through that durable path returned the same command output hash as Legion and OMEN. With RTK enabled, the output went from 33,092 to 1,929 bytes and the single recovery artifact matched independent ripgrep bytes. With `RTK_DISABLED=1`, OpenCode returned all 33,092 bytes verbatim and created no recovery artifact. Both runs completed one Bash call. The default Ubuntu executable still selects 1.18.35.

Ubuntu's default executable was subsequently switched atomically to the digest-pinned 1.19.5 copy. Both `~/.local/bin/opencode` and the existing `/usr/local/bin/opencode` alias resolved to it and reported 1.19.5. The private runtime directory retained the prior Volta target in `previous-default`. The staged launcher passed the native Bash canary through normal PATH resolution, with the same 33,092-to-1,929-byte result and byte-identical recovery. This activation did not change Paperclip pins or the dirty fleet checkout.

A separate readback of the actual Ubuntu default OpenCode profile resolved its effective configuration and found its managed RTK plugin reference on the upgraded runtime. The doctor verified the installed RTK OSS 1.2.1 archive digest and found the declared bundle revision `2dac904b`. This readback did not execute a tool under the default profile. Its two previous observations remain distinct: native Bash worked in the staged scoped profile and the actual default profile's plugin declaration resolves.

## Installed native RTK profile hook

Ubuntu, Legion and OMEN each ran OpenCode 1.19.5 directly through the installed default executable with no staged shell launcher. A private test home loaded a byte-for-byte copy of the installed native RTK plugin declaration and used the installed bundle through the declaration's absolute file URL. The loopback provider drove one eligible Bash search per host. Each retained one exact artifact matching the independent ripgrep hash above and presented 1,953 of 33,092 bytes. The isolated RTK state and provider settings were removed with the fixture. The check verifies the installed native activation path with a controlled profile, separate from registered-worker coverage.

## Registered-worker receipt sample

A read-only Paperclip database query selected the 30 latest retained local-file logs from `opencode_local` runs created on December 2, 2026 UTC up to the time of the audit. The RTK doctor parsed all 30. Across 460 Bash tool events, every event carried a receipt, and the doctor found zero confirmed eligible commands and zero filtered outputs. This verifies receipt generation in the sampled registered runs. It establishes no filtering rate because the eligible denominator is zero. The audit did not wake workers or modify budgets.

The aggregate receipt breakdown is 343 exact-output exceptions, 91 unqualified calls and 26 raw results. The unqualified bucket contains two `sed` calls (7,490 bytes) and 89 calls reported as `other` (341,348 bytes). The `other` label does not identify a specific command family or justify a new filter. The initial published total of 469 was incorrect. This aggregate comes from a single parse of all 30 logs.

A host-local pass over those 89 `other` receipts grouped the retained commands by a fixed first-token allowlist and shell syntax without exporting command text, arguments or output. Compound forms accounted for 81 calls and 318,996 bytes. The largest standalone group was four `cat` calls totaling 21,765 bytes. These are generic file reads with no proof that their output can be shortened without changing the task. Preserve the existing exact-output rules and require narrower workload evidence before expanding the eligible corpus.

The database supplied final byte counts and SHA-256 digests for 23 of the
30 sampled logs. All 23 matched their retained files. They contained 416
Bash events with receipts and zero filtered results. The remaining seven
logs were readable but lacked final digests.

A later production run, `2cb8689c-4427-4dca-95fc-55b665774796`, timed out.
Its retained log matched the database's 367,113-byte length and SHA-256
`1559206c050c79abb024b1105a5ae485030f5bc47c406ab41c4855ab4f6528bd`.
It recorded eight exact and five unqualified Bash results, all with
receipts. This establishes live receipt generation through the timeout.
