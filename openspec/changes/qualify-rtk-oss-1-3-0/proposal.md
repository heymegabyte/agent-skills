# Qualify RTK OSS 1.3.0

The fleet pins RTK OSS 1.2.1. Upstream 1.3.0 adds recall accounting by invocation and changes Git output handling, Gemini trust handling, and rewrite permission decisions. Qualifying the release could improve recall coverage and preserve diagnostics in the affected cases. [Upstream release](https://github.com/rtk-ai/rtk/releases/tag/v1.3.0)

The Codex integrator owns this change. Review priority is high because the release changes command permission handling. Promotion depends on audited OSS artifact provenance, the pinned release contract, and live authorization and output parity on representative approved profiles.

## Acceptance

- Verify source revision, release artifact digests, and OSS flavor for each supported platform. Exercise staged upgrade and rollback without losing the prior verified binary or changing unrelated settings.
- Run the existing CLI and adapter contracts on macOS and Linux. Exercise the changed Git, rewrite permission, and recall behaviors with scoped fixtures. Compare recall counters with observed invocations before consuming them in fleet metrics.
- Repeat live allow, ask, deny, exact-output, and recovery canaries on the affected profile types before promoting the pin.

The first isolated macOS arm64 check verified SHA-256 `a6c8188d84e0f412418748febb2fe9ae819bf79974d7822384b072a7f9de10fc`. The existing CLI contract passed with its expected version changed in memory to 1.3.0. It covered rewrite outcomes, exact-output preservation, recall, isolated accounting, and interruption. The fleet pin remains at 1.2.1 pending the remaining gates.

## Ubuntu x86_64 comparison

At repository revision `7c904b3f`, both isolated Linux OSS archives matched their published SHA-256 digests. The current pin passed all 25 contract checks. The 1.3.0 candidate passed 24 of 25, with 28 of 30 lanes producing recoverable presentations in the parallel recovery fixture. Three focused repeats with sanitized degradation diagnostics verified 26, 27, and 27 lanes. Each unverified lane hit the adapter's existing three-second filter timeout and fell back to raw output. All runs created 30 distinct stores. The aggregate isolation assertion also fails when a neighboring lane lacks a reference, so this result provides no evidence of a cross-run read.

Keep the current pin while isolating the source of timeouts under eight concurrent filters. Before promotion, require repeated 30-of-30 recovery at the same concurrency and the existing timeout, followed by live profile canaries.

A follow-up Ubuntu experiment kept the eight-way concurrency and three-second timeout fixed. Both versions completed 30 of 30 direct filter calls with fresh shared and per-lane databases under an isolated home. Under the inherited home, 1.3.0 still failed the parallel recovery check in three full contract runs with a fresh `RTK_DB_PATH` each time. Direct probes with the same fresh-database configuration completed 26 of 30 with the inherited environment and 26 of 30 with only `XDG_CONFIG_HOME` redirected. Redirecting `HOME`, `XDG_DATA_HOME`, or `XDG_CACHE_HOME` individually each restored 30 of 30 for the tested batch. These results localize the problem to inherited host state or its interaction with the candidate. They leave the precise cause and live-profile compatibility open.

A temporary syscall trace of synthetic filter calls showed the slow candidates repeatedly accessing the default RTK data store and sleeping in roughly 100 ms increments. The slowest traced process completed in 5.1 seconds. A separate paired recovery probe held the fresh tracking database, eight-way concurrency, and three-second timeout constant. The inherited recall store yielded 29 of 30 recoveries with one filter timeout. Three batches with only `RTK_RECALL_DB` pointed to a fresh run-local store each verified 30 of 30 recoveries and all cross-run rejection checks. Upstream selects a separate recall database through that environment variable. This establishes the recall-store dependency on the tested host. Promotion still requires compatibility with existing recall history and proof that any store routing preserves recall for model-issued commands. [Upstream recall database selection](https://github.com/rtk-ai/rtk/blob/v1.3.0/src/core/retriever.rs#L160-L172)

The shared completed-output adapter now disables native recall and tee only inside its internal presentation filter. The adapter already keeps full bytes in its bounded per-run artifact store, so the change removes a duplicate host-wide copy and the associated lock dependency. The contract verifies that adapted ripgrep output recovers byte for byte from the private store, emits no native recall hint, and creates neither a native recall database nor tee output. The separate native CLI recall check still passes. On Ubuntu, the updated 27-check contract including real ripgrep passed once on 1.2.1 and three consecutive times on 1.3.0 with the inherited environment. Local 1.2.1 and the OpenCode callback test also passed. Installed profiles and the binary pin still require live verification before promotion.

Two live macOS Claude Code subscription canaries used the adapter from `9ee825b9` in process-scoped settings, first with the pinned 1.2.1 binary and then with checksum-verified 1.3.0. Each model turn returned the randomly generated final match from a 250-line ripgrep fixture. Each run recovered the complete Bash payload from its private adapter store and left the supplied native recall database and tee paths without output. These were scoped Bash-allow canaries. Default activation, allow/ask/deny parity across the affected profiles, and production promotion remain open.

A live Ubuntu OpenCode canary used the installed `e42fbfcb` profile with the verified Linux 1.3.0 OSS binary selected only in the process PATH. One model-issued DeepSeek Flash Bash call reduced 9,663 bytes to 496 in 299 ms, returned the expected final token, and recovered the complete raw output byte for byte. The receipt identified `rg`, and neither the designated native recall database nor tee output was created. The executable selected by the ordinary host PATH remained 1.2.1 and the activation file was byte-identical. Candidate authorization and migration checks remain open.

An Ubuntu compatibility canary verified both Linux OSS archives and seeded a disposable SQLite recall and tracking store with 1.2.1. The 1.3.0 candidate recovered the existing 250-line artifact byte for byte and wrote a second recoverable artifact. Version 1.2.1 still recovered the original bytes from the store after those operations and from a separately restored pre-upgrade backup. Both versions' gain reports counted the two tracked commands. This closes the synthetic recall migration and backup readback check for Ubuntu x86_64. Existing user data and the default binary were outside the probe.

## Release artifact verification

The upstream tag resolves to `b3693b49c56ce2bf8d6529600a8a586345a6f226`. GitHub reports the source commit signature verified. Each explicitly named OSS archive matched the release API's size and SHA-256, contained a regular executable member named `rtk`, and matched the intended architecture when inspected. [Upstream v1.3.0 release](https://github.com/rtk-ai/rtk/releases/tag/v1.3.0)

| Target | SHA-256 |
| --- | --- |
| aarch64-apple-darwin | `a6c8188d84e0f412418748febb2fe9ae819bf79974d7822384b072a7f9de10fc` |
| x86_64-apple-darwin | `ba587b28643cdb883985b9546a8c919ca115f443c18d423549276f3211ae9fcb` |
| aarch64-unknown-linux-musl | `432098dc93120f5645c6e69c7b2b5bbd50f754fd0139fcac4faa35dcdd71b68e` |
| x86_64-unknown-linux-musl | `e24a74d05cc66fe7e4eaa31421198314bbb68ad434570141808c58ee2bf4035a` |

Execution evidence currently covers macOS arm64 and Ubuntu x86_64. The other two archive checks establish integrity and architecture only.

Ubuntu's installed OpenCode profile passed a live native-deny pair on the approved DeepSeek Flash route. The current 1.2.1 pin and checksum-verified 1.3.0 candidate each received one model-issued Bash request matching a process-local deny rule. Both reported one native denial. The sentinel was absent and no RTK tool receipt appeared in either run. The activation declaration remained byte-identical. The candidate used a process-only PATH. Hosted control-plane run `46398489317` also passed for the atomic installer revision `6ca8c136` using the current pin.

OMEN (Linux x86_64) passed the isolated CLI and adapter contract from `1e76b7d0` once on its installed 1.2.1 binary and three times on 1.3.0. Each run used its own tracking database and exercised the 30-lane recovery fixture, real ripgrep, and native recall. The candidate archive matched the Linux x86_64 digest above. The candidate contract changed only the expected version in the disposable copy. OMEN's default binary remained 1.2.1 after the runs.

OMEN's installed OpenCode 1.19.5 profile loaded bundle `f29e7d96` and used the 1.3.0 OSS executable selected for one process. On the registered `litellm/deepseek-flash` route, one model-issued `rg -nH --` command exited 0, reduced 28,600 bytes to 1,095, and returned the correct final match. The private artifact recovered exactly the independent ripgrep output. No native recall database was created. A control using an unqualified ripgrep shape returned all 17,957 bytes and the correct final match. The profile declaration was byte-identical and the ordinary PATH still resolved 1.2.1. This verifies OMEN's live eligible and unqualified output paths. The remaining authorization matrix and release promotion are open.

Owner Mac Claude Code 2.1.197 passed a paired live deny check on the subscription route with the checksum-verified macOS arm64 1.3.0 candidate. Each turn attempted the same scoped sentinel-creation operation and reported one matching native Bash denial. Both the RTK kill-switch control and the enabled adapter run left the sentinel and recovery store absent. Settings were process-scoped and the candidate was never installed as the default.

The same Mac profile passed live interactive ask outcomes with the 1.3.0 candidate and completed-output adapter enabled. In two disposable workspaces, Claude displayed the native permission prompt for the exact sentinel command while both the sentinel and recovery store were absent. Escape interrupted the request and left both absent. Selecting the prompt's one-time Yes option created the sentinel. The permission and hook declarations were supplied only for the disposable sessions. An earlier PTY automation attempt did not recognize the terminal prompt and was excluded from qualification.
