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

Native execution evidence covers macOS arm64, Ubuntu x86_64, Linux arm64, and Intel macOS. The Intel artifact also passed a separate translated runtime check.

Ubuntu's installed OpenCode profile passed a live native-deny pair on the approved DeepSeek Flash route. The current 1.2.1 pin and checksum-verified 1.3.0 candidate each received one model-issued Bash request matching a process-local deny rule. Both reported one native denial. The sentinel was absent and no RTK tool receipt appeared in either run. The activation declaration remained byte-identical. The candidate used a process-only PATH. Hosted control-plane run `46398489317` also passed for the atomic installer revision `6ca8c136` using the current pin.

OMEN (Linux x86_64) passed the isolated CLI and adapter contract from `1e76b7d0` once on its installed 1.2.1 binary and three times on 1.3.0. Each run used its own tracking database and exercised the 30-lane recovery fixture, real ripgrep, and native recall. The candidate archive matched the Linux x86_64 digest above. The candidate contract changed only the expected version in the disposable copy. OMEN's default binary remained 1.2.1 after the runs.

OMEN's installed OpenCode 1.19.5 profile loaded bundle `f29e7d96` and used the 1.3.0 OSS executable selected for one process. On the registered `litellm/deepseek-flash` route, one model-issued `rg -nH --` command exited 0, reduced 28,600 bytes to 1,095, and returned the correct final match. The private artifact recovered exactly the independent ripgrep output. No native recall database was created. A control using an unqualified ripgrep shape returned all 17,957 bytes and the correct final match. The profile declaration was byte-identical and the ordinary PATH still resolved 1.2.1. This verifies OMEN's live eligible and unqualified output paths. The remaining authorization matrix and release promotion are open.

Owner Mac Claude Code 2.1.197 passed a paired live deny check on the subscription route with the checksum-verified macOS arm64 1.3.0 candidate. Each turn attempted the same scoped sentinel-creation operation and reported one matching native Bash denial. Both the RTK kill-switch control and the enabled adapter run left the sentinel and recovery store absent. Settings were process-scoped and the candidate was never installed as the default.

The same Mac profile passed live interactive ask outcomes with the 1.3.0 candidate and completed-output adapter enabled. In two disposable workspaces, Claude displayed the native permission prompt for the exact sentinel command while both the sentinel and recovery store were absent. Escape interrupted the request and left both absent. Selecting the prompt's one-time Yes option created the sentinel. The permission and hook declarations were supplied only for the disposable sessions. An earlier PTY automation attempt did not recognize the terminal prompt and was excluded from qualification.

Legion's installed OpenCode 1.19.5 profile passed live rejection and approval tests on the registered `litellm/deepseek-flash` route with the checksum-verified 1.3.0 binary selected only in the child PATH. Two disposable, authenticated loopback servers each queued the exact model-issued Bash request under a command-specific ask rule. The sentinel was absent before both replies. Reject left it absent and produced a native tool error with no RTK receipt. One-time approval created it and produced a completed tool result with an unqualified receipt and 11 identical raw and presented bytes. Both servers and fixtures were removed. The installed plugin declaration was byte-identical, and the ordinary PATH still selected 1.2.1.

A separate Legion turn with the same candidate and provider used one model-issued Git porcelain status command against a disposable repository with spaces and Unicode in its filenames. The command exited 0. The adapter classified the result as exact, and all 46 bytes matched an independent Git invocation. No native recall store was created. The command used Git's explicit repository argument after a prior attempt inherited a different Bash working directory and correctly left its exit-128 diagnostic raw.

The owner Mac OpenCode 1.19.4 default profile loaded `09051022` and passed on `litellm/deepseek-flash` via the standard broker-backed launcher. The verified arm64 OSS 1.3.0 executable was selected only in the child PATH. In session `ses_dd2840888ffemvTu5S9uAiML4W`, the model issued one indexed ripgrep Bash call, reducing 20,692 bytes to 834 in 94 ms, and returned the correct final match. The private artifact matched independent ripgrep stdout byte for byte. The profile declaration stayed byte-identical and the ordinary PATH selected 1.2.1. The persisted OpenCode session reports 180,830 input tokens, 111 output tokens and 3,328 cache-read tokens. This is a single candidate run and provides no estimate of release-to-release token savings.

The promoted Ubuntu native OpenCode 1.18.35 profile at `09051022` passed a separate 1.3.0 canary on the approved direct DeepSeek Chat route. The Linux x86_64 OSS archive matched the digest above and the candidate executable was selected only in the child PATH. Session `ses_dd27b03d3ffelanGXp9bABxswh` issued one indexed ripgrep Bash call. The hook reduced 18,592 bytes to 806 in 98 ms, and the model returned the correct final match. Recovery matched independent stdout byte for byte. The profile declaration remained byte-identical and the normal PATH still reported RTK 1.2.1. This qualifies the current native Ubuntu bundle on direct Chat. The separate native LiteLLM Flash route remains unverified on this bundle.

The deployed gateway 1.0.16 Claude hook also passed a live Ubuntu candidate check through the registered Claw Router DeepSeek route. Session `316fa7cf-e447-41b3-b43a-3977e028a2c1` used the digest-verified Linux x86_64 OSS 1.3.0 executable only in its inline hook. The result shrank from 18,611 bytes to 876 in 14 ms, the artifact matched independent stdout with native newline handling, and the model returned the correct final match. The shared profile yielded and created no duplicate recovery entry. Shared settings remained byte-identical, and ordinary PATH still reported 1.2.1. This verifies candidate compatibility with the deployed gateway hook in a scoped Claude process. The production service pin was outside the canary.

## Nx multi-target diagnostics

A fresh macOS arm64 OSS 1.3.0 archive matched the recorded SHA-256 and ran only from a disposable directory. A real Nx 21.6.5 workspace ran twelve targets with unique warning lines in direct, pinned 1.2.1, candidate 1.3.0, then direct order. Both direct runs showed all twelve warnings. Both wrapper versions showed eleven, omitting warning 03. Every run exited 0, both wrappers produced 1,447 stdout bytes versus 1,521 directly, and all four runs produced 847 stderr bytes. The candidate therefore carries forward the existing raw requirement for multi-target Nx diagnostics.

An isolated 90-line warning fixture also produced the same result under both versions. Each wrapper showed 60 warning lines, retained the stderr marker and exit 17, and restored all original stdout bytes through its own recall reference. The real and synthetic runs used disposable state. The active fleet pin remains 1.2.1.

The digest-verified macOS candidate also repeated the real Cargo 1.95.0 completed-output comparison against 1.2.1. Both pipes reduced either successful result to 39 bytes and omitted the compiler warning and successful test totals. Both retained the failing assertion in a 477-byte result, and both pipe processes exited 0 while original Cargo exited 101. Separately, the pinned 1.2.1 explicit Cargo wrapper retained the test totals and original exit codes in a fresh-target comparison but still omitted the compiler warning. The current raw requirement for evidence-bearing Cargo test output therefore applies to both tested releases. The fixture used an isolated Cargo home and the active RTK pin stayed at 1.2.1.

The owner Mac executed both digest-verified x86_64 OSS archives under Rosetta. The initial candidate contract stopped at Git because the translated system Git launcher could not load an x86_64 `libxcrun`. A paired probe reproduced exit 1 and the same native diagnostic for direct translated Git, both wrappers, and both bypass commands. The disposable harness then put the installed command-line-tools Git executable first in its fixture PATH and adjusted only the expected candidate version. The 1.2.1 and 1.3.0 Intel binaries each passed all 31 isolated checks, including real ripgrep and the 30-lane fixture. This validates translated Intel RTK binaries with the Mac's available native Git child. It does not establish bare-metal Intel coverage or change host tool selection, RTK installation, or the fleet pin.

The optional hosted candidate gate at `dfd55f14` verified the pinned 1.2.1 baseline and digest-pinned 1.3.0 OSS artifact on native Linux arm64 and Intel macOS. Runs `46520608121` and `46520607146` each passed 32 command-output cases per version and the OpenCode callback test. The job logs confirm the selected runner labels and candidate archive checksum. The candidate used a disposable executable and the regular push and PR jobs retained the original pin. This establishes native contract execution on the remaining two artifact architectures without claiming live agent-profile coverage or promotion.

## Git object and failure parity

A disposable macOS arm64 repository compared direct Git, OSS 1.2.1, and digest-verified OSS 1.3.0 under an isolated home. The fixture blob contained NUL, invalid UTF-8, and two trailing newlines. Direct `git show <blob-oid>` returned seven bytes. The 1.2.1 wrapper returned ten bytes, while 1.3.0 matched the raw seven bytes. Both wrappers matched the bytes for `git show HEAD:binary`. For `git show 'HEAD^{tree}'`, both wrappers returned 26 bytes against Git's 25. Each version's bypass matched direct Git's exit code, stdout, and stderr on all tested object forms. Both wrapped versions also preserved the raw exit 128 and all 192 stderr bytes for `git diff no-such-ref` in this fixture. Keep byte-sensitive Git object output on the raw path.

## Invocation recall accounting

An isolated macOS arm64 comparison used fresh tracking and recall databases for the installed 1.2.1 pin and SHA-256-verified 1.3.0 OSS candidate. Each captured the same 250-line grep output through the native SQLite recall path. Full, one-line, zero-match, and repeated full retrievals emitted 11,142, 43, 0, and 11,142 stdout bytes on both versions. A missing hash failed. The 1.2.1 JSON history had no invocation accounting section. The 1.3.0 `gain --all --format json --history` export recorded exactly four recall events, including the zero-byte and repeated retrievals, with matching byte counts and 5,583 estimated retrieved tokens. All four events had invoking IDs and null source capture IDs, so the export reported four unattributed events and incomplete measurement. Keep native retrieval totals separate from per-capture savings and provider usage. This probe did not exercise adapter-owned recovery, which uses its own receipts. [Upstream invocation accounting tests](https://github.com/rtk-ai/rtk/blob/v1.3.0/tests/recall_accounting_test.rs)

A second digest-verified 1.3.0 probe created two Git projects with identical grep output and a shared disposable native store. The two independent captures emitted the same content hash, which cannot distinguish their source invocations. Each of 105 one-line recalls emitted 39 bytes. The global JSON export reported 105 events and 1,050 estimated retrieved tokens with only 100 event detail rows. Project exports reported 60 and 45 events and one original command each. All visible event rows carried distinct invoking IDs and null source invocation and capture IDs. Use the aggregate field for total event counts, and interpret project scope as where the retrieval ran. The upstream tracking guide confirms that this attribution limit applies to content-hash references and that the initial-command and recall cohorts cannot establish net savings. [Upstream tracking guide](https://github.com/rtk-ai/rtk/blob/v1.3.0/docs/usage/TRACKING.md#invocation-and-retrieval-accounting)

The existing metrics CLI exposes `--database <private-history-db> --native-recall-accounting` as an opt-in collector. It emits only the aggregate recall count, unattributed count, byte-derived token estimate, and measurement completeness. Unsupported exports yield JSON null. It keeps this data separate from the initial command estimates, adapter observations, and actual usage. End-to-end runs against the actual 1.2.1 and digest-verified 1.3.0 binaries verified null on the pin and one explicitly unattributed event on the candidate. The fixture's command marker, content hash, and private directory were absent from both exports. Default calls omitted the new field.

The native recall contract now runs the metrics CLI against the same private database used by the retrieval fixture. It verifies the unsupported export on 1.2.1 and aggregate counts on 1.3.0, plus exclusion of the command marker, recovery hash, and temporary directory. Both macOS arm64 binaries passed the contract with real ripgrep enabled. The existing hosted baseline and candidate jobs run this same contract.

At `ce0b18bf`, hosted Linux arm64 run `46522281472` and Intel macOS run `46522287068` each verified the aggregate recall export on both releases. The default push run `46522253673` passed its RTK job on both attempts. Its initial unit job failed before the deadline fixture wrote its launch marker and passed on retry. The fixture now allows five seconds for startup, verifies that the child was spawned, and schedules the orphan marker relative to the actual deadline. The checks still require exit 124, a single primary launch, and no surviving child marker.

The installed Ubuntu gateway 1.0.18 hook at `70a02540932c98dcd20cff8f5d27335123172b46` passed a process-scoped candidate canary on the registered Claw Router Claude DeepSeek route. Session `4b11e20b-2ce2-40ab-a783-2a3f821f7d81` used the digest-verified Linux x86_64 1.3.0 executable in an inline hook and received one completed Bash receipt with no permission denials. Claude persisted the raw output, and the hook reduced 45,484 bytes to 1,567 in 21 ms. Its session-local artifact matched the independent ripgrep stdout byte for byte and the model returned the correct final marker. An initial run also returned the correct marker but the verifier searched the parent store instead of the session child, so only the second run qualifies recovery. The service retained PID `1060050` and the ordinary executable remained 1.2.1. The candidate ran outside the gateway daemon, with an allow rule only for the disposable command.

## OpenTofu plan diagnostics

OpenTofu 1.13.10 on macOS arm64 planned 16 built-in `terraform_data` resources in a disposable workspace with no external provider. The raw and bypass human-readable plans exited 2 with all 16 creation headings and the plan totals. The 1.2.1 and digest-verified 1.3.0 OSS wrappers also exited 2, but reduced 3,856 bytes to 2,835, exposing only 13 headings and omitting the totals. Both wrappers preserved exit 1 and the 212-byte stderr error for a separate invalid configuration. Both preserved the 18 parseable JSON line types and all 16 change events in the tested `plan -json` form, although both returned a rewrite candidate for that form. The raw exception remains necessary for structured consumers and complete review output. Using bypass with `tofu show -json` against a saved disposable plan matched direct OpenTofu byte for byte on both binaries. No apply or other infrastructure mutation was performed.

The shared completed-output classifier now recognizes direct `git show`, `tofu plan`, `tofu show`, `terraform plan`, and `terraform show` as explicit exact-output paths. These commands already passed through raw under the eligibility allowlist. The explicit classification makes the review exception visible in coverage accounting and prevents later eligibility additions from overriding it. The exact-output corpus verifies unchanged bytes and zero artifact retention for the new cases. Local pinned OSS 1.2.1 passed the full contract with real ripgrep and all 14 exact-output scenarios. Installed immutable bundles still require their own rollout and verification.

The 30-lane contract now reports attempted and denied neighboring recovery reads separately from local artifact failures and allowlisted filter degradation reasons. The pinned 1.2.1 Mac contract recovered all 30 artifacts and denied 30 of 30 neighboring reads with eight concurrent workers. A disposable fault injection made one lane's filter exit 17. The contract correctly failed overall, reported one filter-exit degradation and 29 verified artifacts, and reported 29 of 29 attempted neighboring reads denied. A missing reference reduces the isolation evidence denominator. It is distinct from a read that unexpectedly succeeded. The contract still requires all 30 recoveries and all 30 denials to pass.

The revised contract at `4aa26928` passed hosted Ubuntu x86_64 run `46532074565`. The 1.2.1 and digest-verified 1.3.0 checks each recovered 30 artifacts, denied all 30 attempted neighboring reads, and reported no degradation. The deployed Ubuntu host also ran the same focused fixture in 1.2.1, 1.3.0, 1.3.0, 1.2.1 order using private disposable stores. All four runs recovered 30 artifacts and denied 30 neighboring reads at the existing eight-way concurrency and timeout. This verifies the current contract on the host that exposed the earlier recall-store contention. It provides fixture-level isolation evidence only.

The 30-lane recovery gate now checks every store against all 29 foreign references. The pinned 1.2.1 full Mac contract and the digest-verified 1.3.0 focused Mac fixture each recovered 30 of 30 artifacts and denied all 870 directed foreign reads. A single forced filter exit on the candidate left 29 references. All 841 possible foreign reads were denied and the contract failed overall as intended. This expands storage isolation evidence without launching additional model work or changing the eight-way test concurrency.

The same all-pairs contract passed on native hosted Linux arm64 and Intel macOS at `78792495`. Linux run `46532463316` and Intel macOS run `46532468070` each verified all 870 directed foreign reads were denied on both the pinned 1.2.1 and digest-verified 1.3.0 OSS binaries. Both workflows also passed their control-plane unit jobs. Neither dispatch changed the fleet binary.

The Mac default OpenCode 1.19.4 profile at immutable bundle `53b3bc51d2f111de6f1e527f47d306bd91da8bad` passed a two-command candidate canary through its normal LiteLLM DeepSeek Flash launcher. Session `ses_dd1461851ffe6VaG5aXTrUH0uQ` selected the digest-verified arm64 OSS 1.3.0 binary through the child PATH. One indexed ripgrep result fell from 35,657 to 929 bytes in 127 ms and recovered exact independent stdout. The following Git object result was explicitly classified exact and returned all 59 original bytes. The model returned both expected markers. The installed profile declaration stayed byte-identical, and the ordinary host PATH still reported 1.2.1.

Ubuntu, Legion, and OMEN repeated the two-command candidate canary with the installed immutable OpenCode bundle `53b3bc51d2f111de6f1e527f47d306bd91da8bad`. Ubuntu used OpenCode 1.18.35 on direct DeepSeek Chat in `ses_dd144d566ffewAwL0F6PQeqxzE`. Legion and OMEN used their existing LiteLLM DeepSeek Flash route in `ses_dd1440de9ffeXR8qIAUYQgpqpi` and `ses_dd1440e8dffeUpxeCRO4x38Nu4`. Each digest-verified process-only OSS 1.3.0 binary filtered the 20,407-byte indexed search and recovered it byte for byte. The presented result was 819 bytes on Ubuntu and 807 bytes on both workstations. Each Git object read was classified exact, returned its original 59 bytes, and the model returned both expected markers. All three activation files remained byte-identical and ordinary RTK remained 1.2.1. This verifies the current native Linux bundles and their registered routes.

The installed gateway 1.0.20 Claude hook at `7cfa713b7bddcb0eda859678833f63473577a9c8` passed a process-scoped OSS 1.3.0 canary through the existing Claw Router DeepSeek route. Native session `23bd9a89-e0d6-4421-acc7-f771aae9e564` issued two read-only Bash calls under command-specific allows and returned both expected markers. The indexed ripgrep result fell from 6,676 to 886 bytes in 15 ms. Its one retained artifact matched independent output after removing the trailing newline that Claude omitted. The Git result presented all 58 observed bytes under the exact policy. The shared hook yielded and created no duplicate store. The verified 1.3.0 binary was selected only in the scoped hook. The shared settings remained byte-identical and the default binary remained 1.2.1. This verifies the installed 1.0.20 hook files with the candidate outside the live gateway daemon.

The current Mac Claude Code 2.1.197 subscription hook from `53b3bc51d2f111de6f1e527f47d306bd91da8bad` passed a scoped real-provider canary with digest-verified OSS 1.3.0. Native session `8e0034de-b5e0-4f22-9f6c-10bfa0007886` issued two read-only Bash calls and returned both expected markers. The indexed search fell from 7,756 to 940 bytes in 22 ms, and one private artifact recovered the observed output exactly after Claude's trailing-newline normalization. The Git object result kept all 58 observed bytes under the exact classification. The initial run produced the same classes but emitted the hook receipts in the opposite order. The successful verification matched receipts by command family. The candidate used an inline hook and command-specific allows in the disposable settings scope. The installed subscription settings stayed byte-identical and the ordinary RTK executable remained 1.2.1.

The approved Gemini Carbon model was absent from the real Antigravity 1.5.20 catalog on both Mac and Ubuntu. No substitute route was selected. For the separate native RTK initializer contract, disposable Gemini settings with a project-only allow request were tested against the official pinned and candidate binaries. Both returned `ask_user` for a harmless Git status rewrite when the workspace was untrusted and when the global settings were malformed. This verifies that a candidate is not automatic authorization in those cases. The two cases now run in the paired CLI contract. They do not establish an Antigravity output boundary or a live Carbon model turn.

Hosted Ubuntu x86_64 run `46535753010` at `71472d57` verified both Gemini fail-closed cases end to end with the pinned and digest-verified candidate binaries. All four responses were `ask_user`, with the expected rewrite candidate and no authorization grant. The default push run `46535724612` also passed. These are isolated CLI hook checks. Antigravity still needs the approved Carbon model and a supported output boundary for live verification.

The completed-output ownership contract now supplies a dedicated native tracking database path alongside the native recall and tee paths. Both the full pinned Mac arm64 contract and the digest-verified 1.3.0 focused probe filtered an indexed search, recovered exact bytes from the adapter store, and created none of the three native destinations. On 1.2.1 a separate isolated `gain --all --format json --history` probe also reported zero tracked commands after presentation. This establishes that these internal pipe invocations leave accounting to the adapter receipts. Explicit native RTK commands retain their separately verified tracking behavior.

The isolated CLI contract now checks stdout-only pnpm install failures using a disposable executable with separate progress and diagnostic markers. The active 1.2.1 pin's measured diagnostic loss is recorded explicitly. The 1.3.0 candidate must preserve the entire diagnostic and exit status while dropping progress. This case does not qualify other pnpm output forms for filtering.

The pnpm failure contract passed at `1ec64d64` on local macOS arm64 and hosted [Linux x86_64](https://github.com/heymegabyte/agent-skills/actions/runs/46555414287), [Linux arm64](https://github.com/heymegabyte/agent-skills/actions/runs/46555535867), and [Intel macOS](https://github.com/heymegabyte/agent-skills/actions/runs/46555671555). All four compared the existing pin with the verified candidate. The three hosted jobs reported exit 17 for both pins, zero diagnostic bytes for 1.2.1, and all 36 diagnostic bytes for 1.3.0.

The wire-level Gemini hook cases and the hosted platform matrix are qualified at fixture scope. The approved Antigravity Carbon route and a model-facing shell result boundary remain open. Direct Ubuntu Claude accounts remain signed out. Ubuntu Codex verified model-issued explicit RTK search and byte-exact full recall with a process-scoped file-backed MCP credential store. Default startup with the existing Secret Service and automatic interception remain open. See the [fleet acceptance matrix](../qualify-rtk-native-shell-interception/acceptance.md) for those live-profile dependencies.

On macOS arm64, a disposable Git repository had two local branches, one remote-only ref, and the corresponding symbolic remote HEAD. Plain Git excluded the remote-only branch. The active OSS 1.2.1 explicit wrapper included it, while the digest-verified 1.3.0 candidate matched the local-only result. Both wrappers omitted the symbolic remote HEAD from the `git branch --all` display. Direct Git and both wrappers exposed it for `--remotes`. All nine calls exited 0. The guide now keeps branch inventories raw for complete ref evidence. The completed-output adapter does not qualify branch listings for filtering.

A real Git fixture on macOS arm64 contained a filename spelling Git's clean-tree message followed by `zz-after.txt`. Native `git status --long` included both files in 228 bytes. The active OSS 1.2.1 explicit wrapper exited 0 but dropped the later file. The digest-verified 1.3.0 candidate kept it, consistent with upstream commit `3a0542e`. The separate built-in `git-status` pipe kept the later file on both versions, and the shared completed-output adapter returned all 228 bytes unchanged on both. This qualifies the deployed adapter boundary for the specific fixture and documents the direct-wrapper limitation in the command guide.

The Git branch inventory contract at `6d4267f8` passed the paired checks on hosted [Linux x86_64](https://github.com/heymegabyte/agent-skills/actions/runs/46565461069), [Linux arm64](https://github.com/heymegabyte/agent-skills/actions/runs/46565641911), and [Intel macOS](https://github.com/heymegabyte/agent-skills/actions/runs/46565645624). The clean-message filename contract at `6af2ad48` also passed on [Linux x86_64](https://github.com/heymegabyte/agent-skills/actions/runs/46566970367), [Linux arm64](https://github.com/heymegabyte/agent-skills/actions/runs/46567913667), and [Intel macOS](https://github.com/heymegabyte/agent-skills/actions/runs/46567913217). The hosted logs verify the direct-wrapper difference between releases and preservation at the completed-output boundary. They do not establish default-profile activation.

The owner Mac ran the full 39-case CLI contract at source revision `9089e660` with the official arm64 OSS candidate. The release archive matched the recorded SHA-256 before extraction. All 39 cases passed with the local TypeScript, pnpm, mise, ESLint, and ripgrep executables, matching the pinned 1.2.1 baseline count. The optional local mise and ESLint cases extend the hosted candidate matrix. The candidate executable ran from a disposable directory and did not replace the active fleet pin.

Ubuntu, Legion, and OMEN each passed all 38 available CLI contract checks with both the installed 1.2.1 baseline and the checksum-verified Linux x86_64 OSS 1.3.0 candidate. The same `1781382a` source archive exercised local TypeScript, pnpm, mise, and ripgrep on each host. ESLint was unavailable on the sampled PATHs. An initial archive containing only `control-plane` restored all 250 native recall rows but failed the metrics export assertion because the exporter also reads the canonical policy file. Repeating with both `control-plane` and `policies` passed on all three hosts. The candidate was extracted into a temporary directory on each host, leaving the installed pin in service.

The native recall contract now identifies missing policy files, exporter failures, and malformed exporter JSON without printing private helper output. A disposable partial source archive returned `policy-missing` with exporter exit 1. Adding the policy directory returned `ok` with exit 0 and verified accounting. Both probes recalled the same 9,892 bytes, making it possible to distinguish a packaging error from a recall regression.

Upstream's new `dev-1.3.1-rc.709` prerelease is on a diverged develop history and includes changes for preserving modes on files rewritten by `rtk init`. Stable 1.3.0 remains the release candidate under review. A paired macOS arm64 check exercised `rtk init --global --codex` in two disposable `CODEX_HOME` profiles under umask 022. Both stable 1.2.1 and the checksum-verified 1.3.0 exited 0, kept the existing config.toml bytes, retained the unrelated native hook, and preserved mode 0600 on the existing AGENTS.md and hooks.json they rewrote. An initial invocation with optional patch and trust flags was rejected before any write. This verifies only the Codex initializer's observed write paths. The prerelease did not replace either tested stable executable.

The verified 1.3.0 candidate is now staged in the real managed user prefixes on the owner Mac, Ubuntu Proxmox, Legion, and OMEN. The canonical installer at `559be8cb` was supplied the audited candidate constants for stage-only execution. Each host verified the archive against the platform-specific SHA-256, checked the executable version, repeated staging offline, and confirmed the active 1.2.1 symlink stayed byte-identical. The managed Mac candidate then passed the 37-case contract with real ripgrep. Hosted Jest-inclusive release checks also passed on Ubuntu x64, Ubuntu ARM64, and Intel macOS. The fleet declaration and default executable remain pinned at 1.2.1 pending profile promotion.

Legion's offline activation rehearsal used the actual managed 1.2.1 and 1.3.0 caches and the canonical installer in a disposable prefix. It verified the 1.2.1 link, switched atomically from the declared old pin to 1.3.0, then restored 1.2.1 and confirmed both verified binaries remained in the rehearsal prefix. The 1.3.0 command reduced real ripgrep output from 17,892 to 1,897 bytes; bypass matched all 17,892 native bytes. Legion had live Claude and Codex processes, so the rehearsal used an isolated link and confirmed the shared link stayed byte-identical. The durable staged candidate and caches remain available for promotion.

The canonical installer now exposes `python3 bootstrap/install-rtk.py --stage-candidate`. Its audited OSS manifest is shared by host staging and the hosted candidate job. The option checks the archive digest and executable version and stages into the managed version directory. It is mutually exclusive with activation and removal. The owner Mac, Ubuntu, Legion, and OMEN passed the command with `--offline` against their retained caches and still selected 1.2.1. All 14 setup tests passed on macOS system Python.

Hosted qualification of the canonical staging command passed on [Ubuntu x64](https://github.com/heymegabyte/agent-skills/actions/runs/46591538852), [Ubuntu ARM64](https://github.com/heymegabyte/agent-skills/actions/runs/46591542239), and [Intel macOS](https://github.com/heymegabyte/agent-skills/actions/runs/46591546034), all at `ec1885ab`. The initial Linux matrix stopped before candidate staging because the existing concurrent telemetry test exposed a journal initialization race. After the fix, the same matrix staged 1.3.0 and passed both pinned and candidate contracts. The global pin remains 1.2.1.

The fleet doctor at `078e72c7` can verify the managed candidate directly with `python3 control-plane/rtk-doctor.py --candidate --cache`. The default command uses the active pin, and the hosted candidate job verifies provenance before its contracts. Owner Mac, Ubuntu, Legion, and OMEN returned installed OSS 1.2.1 for the default probe and installed OSS 1.3.0 for the managed candidate. An explicit 1.2.1 executable passed to candidate verification was rejected for differing from the verified candidate archive. All 14 setup tests and 27 lint gates passed.

Hosted candidate staging, doctor provenance, and pinned-versus-candidate contracts passed on Ubuntu x64 at `078e72c7` and on Ubuntu ARM64 and Intel macOS at its documentation-only follow-up `29341397`. The hosted jobs exercised the same digest manifest and included the workspace-local Jest JSON bypass cases. [Ubuntu x64](https://github.com/heymegabyte/agent-skills/actions/runs/46593257765) · [Ubuntu ARM64](https://github.com/heymegabyte/agent-skills/actions/runs/46593422957) · [Intel macOS](https://github.com/heymegabyte/agent-skills/actions/runs/46593426535).

All three live Ubuntu Proxmox runner listeners passed the OSS 1.3.0 contract under their actual UID and PATH in disposable runner workspaces. The candidate was verified against the cached Linux x64 archive before explicit invocation. On each listener, real ripgrep output went from 10,645 to 495 bytes. This qualifies runner-local candidate execution while the scheduled callers still await post-promotion events.

The hosted workflow at `ea709279` now pins ESLint 10.15.0 and runs the real warning, warning-budget failure, and JSON fixtures for both releases. Both verification steps logged the ESLint fixture and passed on [Ubuntu x64](https://github.com/heymegabyte/agent-skills/actions/runs/46597079392), [Ubuntu ARM64](https://github.com/heymegabyte/agent-skills/actions/runs/46597079386), and [Intel macOS](https://github.com/heymegabyte/agent-skills/actions/runs/46597079487). The ordinary [push gate](https://github.com/heymegabyte/agent-skills/actions/runs/46597067090) also passed with 1.2.1. These runs add a durable cross-platform ESLint check without switching the active pin.

The staged 1.3.0 candidate ran the four-turn Sonnet evaluation without
switching the active 1.2.1 pin. All four turns passed output parity and
three answered exactly. One filtered turn returned the marker with extra
text. An offline replay of the same 250-row command fixture supplied
identical raw callback bytes, recovery path, and artifact reference to
the post-execution adapter for both releases. Both produced the same
1,351-byte preview byte for byte and retained all 27,149 callback bytes.
This rules out a version-specific difference in preview bytes for that
fixed fixture. See the [paired workload evidence](../evaluate-rtk-paired-workloads/proposal.md).

The macOS arm64 doctor verified archive provenance while checking the same
synthetic project-local filter on OSS 1.2.1 and staged OSS 1.3.0. Both reported
absent, untrusted, trusted, then drifted after an edit, with exits 0, 1, 0,
and 1. Each explicit trust operation targeted a disposable Git repository
from an isolated home. The probe covered filter-file trust readback and
drift detection, while runtime filter behavior remains covered by the
command contract.

Ubuntu Proxmox, Legion, and OMEN independently exercised the staged Linux
OSS 1.3.0 trust listing in disposable Git repositories and isolated homes.
Each listing started empty, recorded the exact SHA-256 after explicit trust,
and kept the old digest after the filter changed. This independently
verifies the Linux candidate's native listing behavior used by the doctor.

A live Sonnet pair exercised `rg --json -nH -- RTK_EVAL_ROW index.txt`
with the archive-verified arm64 candidate selected and the invocation-local
hook enabled and disabled. Each turn made one Bash call, exited 0, answered
exactly, and returned 768 tool-output bytes with no recovery artifact.
An initial cross-invocation byte comparison failed. Comparing parsed JSON
after excluding ripgrep's per-run elapsed fields matched the independent
baseline in both modes. The result verifies structured-data parity across
invocations. A same-invocation capture would be needed to establish exact
callback-byte parity for this particular live fixture.

A same-invocation Sonnet canary closed the byte comparison gap. A disposable
PATH shim called the real ripgrep once, captured its stdout, and forwarded
stdout, stderr, and exit status. With the archive-verified arm64 1.3.0 hook
enabled, the model-facing result matched 768 of 769 source bytes exactly,
with Claude removing the final newline at its native boundary. All JSON
timing fields matched. The turn made one Bash call, exited 0, answered
exactly, and created no recovery artifact.

A live no-match Sonnet pair also used the staged arm64 candidate. The enabled
turn invoked the exact search once and a disposable shim recorded exit 1
with empty stdout and stderr from real ripgrep. The disabled turn matched an
independent raw exit-1 baseline. Each model-facing result was “(Bash completed
with no output)” and each model returned the expected no-match answer. The
enabled turn created no recovery artifact. Claude's default rendering omitted
the numeric exit code in both modes.

The owner Mac verified the official latest release still resolves to OSS candidate 1.3.0 and rechecked the staged archive with the candidate doctor. A live default OpenCode turn used an invocation-scoped PATH wrapper that recorded one call to the archive-verified candidate's `pipe` command. The existing LiteLLM DeepSeek V4 Pro route issued one Bash search, exited 0, and returned the exact marker with empty stderr. Its native receipt recorded 22,239 raw bytes, 1,261 presented bytes, 120 ms presentation time, and zero missing receipts. An earlier turn's exporter failed to read the disposable transcript, which was created without owner-only mode. The second run validated the native receipt and candidate invocation independently. The installed shared executable still reports 1.2.1.

The CLI contract and hosted optional candidate job now resolve their expected versions from the installer declaration. The hosted job still requires exactly one executable in the fresh stage prefix and verifies it against the candidate archive before running contracts. This removes independent pin and candidate version literals from the verification entry points. Both canonical selectors passed all 37 local macOS contract checks with real ripgrep. The shared pin remains 1.2.1.

The canonical installer exposes guarded `--activate-candidate` and `--rollback-candidate` operations. Both derive the expected previous managed target from the platform artifact manifest and use the existing locked atomic link replacement. An offline Mac rehearsal with the real cached archives first rejected activation in an empty prefix, then installed the pin, staged the candidate, activated twice, and rolled back twice. The link selected 1.2.1, 1.3.0, and 1.2.1 at the expected points and both verified executables remained available. All 14 setup tests passed with the control-plane module path. The shared installation was outside the rehearsal.

The retained Mac OpenCode candidate session `ses_dcb7f127cffezwzlBbdCIteGnT` supplied its private recovery reference. The canonical recovery CLI returned all 220 lines and 22,239 bytes. They matched the deterministic fixture structure and final newline exactly, and the first-line marker matched the retained model reply. The disposable source repository had already been removed, so this comparison reconstructs the expected fixture from its generator and the recovered marker. It does not use a saved independent stdout digest. The hosted activation and rollback extension was dispatched at `1729dbb1` on [Ubuntu x64](https://github.com/heymegabyte/agent-skills/actions/runs/46793113320), [Ubuntu ARM64](https://github.com/heymegabyte/agent-skills/actions/runs/46793151899), and [Intel macOS](https://github.com/heymegabyte/agent-skills/actions/runs/46793151805).

The hosted candidate step, including offline activation and rollback through the managed link, passed at `1729dbb1` on Ubuntu x64, Ubuntu ARM64, and Intel macOS. Separately, the Mac default OpenCode launcher ran a live no-match canary with the checksum-verified candidate available only on that invocation's PATH. The existing LiteLLM DeepSeek V4 Pro route issued one exact ripgrep command. Native Bash retained exit 1 and the 11-byte OpenCode rendering unchanged with a raw receipt. The candidate's pipe command was never called, matching the fail-open boundary. Independent ripgrep returned exit 1 with empty stdout and stderr. The agent returned the exact expected answer and the launcher exited 0.

A paired owner-Mac Claude Code 2.1.197 canary selected archive-verified OSS
1.2.1 and 1.3.0 through the existing process-scoped launcher. Both used the
normal signed-in Sonnet route and tried the same exact Bash command once.
Native Claude reported one permission denial and one tool error in each
turn. Both processes exited zero, with the sentinel absent and no recovery
files. The managed executable link and Claude settings matched their
starting state. This verifies original-command denial on the
completed-output hook path with the candidate present.

## OMEN native OpenCode candidate turn

The installed OpenCode 1.19.5 profile ran one native Bash search through
the ordinary LiteLLM DeepSeek V4 Pro launcher. A process-local PATH shim
selected the staged OSS 1.3.0 executable, recording exactly one
invocation of its presentation filter. The cached archive matched the
declared SHA-256, and the staged executable matched the archive member.
The managed link continued to select 1.2.1.

Bash exited zero with no native truncation and the model returned the
expected answer. The receipt recorded 41,378 raw bytes, 1,732 presented
bytes and 46 ms presentation time. The model included an extra dot
argument, which added a second search path. The original single-path
baseline did not apply. An independent exact-command replay against a
recreated fixture matched all 502 lines and 41,378 recovered bytes,
SHA-256 `a45aa803e3dc2474c71e7182fcfedfee19b41fb0b103c4d06b3c907039241f9a`.
The synthetic checkout and process-local shim were removed.

## Legion native OpenCode candidate turn

The installed Legion OpenCode 1.19.5 profile used the existing LiteLLM
DeepSeek V4 Pro route and the same managed RTK plugin. The invocation
selected the staged OSS 1.3.0 executable through a process-local PATH
shim. The cached archive matched its declared digest, the executable
matched the archived member, and the shared link kept selecting 1.2.1.

The agent issued exactly one native Bash call using the requested
single-file literal ripgrep command. It exited zero with no native
truncation and returned the exact fixture answer. One invocation of
the candidate pipe filter presented 992 of 20,440 bytes in 68 ms.
Canonical recovery matched the independent pre-turn capture byte for
byte, SHA-256
`2e89719e4662a93a68173df9b218c959d809c5b2ae143395e557b5a9ef8a84ab`.
The disposable checkout and shim were removed after preserving the
private receipt and baseline.

## Ubuntu native OpenCode candidate retest

Ubuntu's ordinary LiteLLM launcher failed closed before inference with
exit 4 because its broker key was unavailable. The dedicated scoped
OpenCode LiteLLM key was also unavailable to the current account. No
other credential was supplied to either LiteLLM route.

The separately configured direct DeepSeek Chat route used in earlier
Ubuntu canaries passed on OpenCode 1.18.35 and the currently installed
managed RTK plugin. The candidate archive and executable matched, and
the process-local shim observed exactly one candidate pipe invocation.
The requested literal Bash search exited zero with no native truncation,
and the model returned the exact answer. The candidate presented 1,005
of 20,441 bytes in 247 ms. Canonical recovery matched independent
pre-turn stdout, SHA-256
`a16ea5e0f966a1bfddd5eb068788c3874ec0663c7e601a11433bb755d5546268`.
The managed 1.2.1 link remained byte-identical.

The four previously tested hosts now have live native OpenCode candidate
evidence. This retest covers Ubuntu direct Chat. Ubuntu LiteLLM and the
remaining affected production profiles retain their own verification gates.

## Ubuntu Antigravity candidate search and recovery

The installed Antigravity 1.5.22 CLI used the currently approved Hydrogen
High route and kept its terminal sandbox enabled. Invocation-only
settings allowed the one literal read-only search. The workspace copy
of the staged OSS 1.3.0 executable matched the archive member and the
canonical Linux x86_64 archive digest. The globally selected executable
continued to be 1.2.1.

The native stream recorded one completed terminal call with the exact
search command and a successful model result with the expected answer.
A host-side full recall using the emitted ID and the same isolated recall
database matched all 20,440 bytes of the independent pre-turn stdout,
SHA-256 `e66b56306e8fbef318e80851f3f22df4a583017668a7432383ee96ef7c6e0c31`.
The disposable workspace and databases were removed. This verifies the
candidate's explicit search path on the approved native route. The
full-recall comparison was run by the verifier. The automatic
Antigravity interception boundary remains unsupported.

A negative control on the same installed Hydrogen High profile allowed
the exact candidate invocation for one filename and requested the search
with a different filename. The native `run_command` terminal event
returned an explicit permission refusal, and the private tracking and
recall databases were never created. The fixture marker was absent from
the stream. The final provider event reported success with an empty
reply, so permission verification used the terminal event rather than
the outer status. The profile's global approval settings were untouched.

## Owner Mac Codex candidate search and recovery

The signed-in Codex subscription completed an ephemeral workspace-write
canary with approval escalation disabled. The workspace-local RTK copy
came from the managed OSS 1.3.0 candidate verified by the installer
doctor. The one native shell call used workspace-local tracking and
recall databases, exited zero, and returned the exact fixture answer.

The native Codex transcript presented 2,078 bytes for a search that
independently returned 20,441 bytes. Host-side full recall from the
native tool result's reference matched the independent capture byte for
byte, SHA-256
`952957e64e3f1688b62638cbfc5ccf2e535af5f4291e3c2aa506d0028d1cee52`.
The provider reported 46,217 input tokens, including 36,352 cached input
tokens, and 83 output tokens. The workspace and scoped databases were
removed. This qualifies explicit candidate execution on the local
subscription path. Automatic Codex output interception remains open.

### Model-invoked native recall accounting

A second ephemeral Mac Codex subscription canary used the audited
workspace-local OSS 1.3.0 binary with its SQLite recall backend and
private run databases. Codex completed exactly two shell calls,
a literal search and full recall piped to SHA-256. The second
native tool result and final answer matched the independent
20,392-byte stdout digest
`cfe73d8cc7556b5ed02272d4b12b34096351ef23d84c5058f1fceed1d13fadbd`.
Both calls exited zero.

The canonical metrics exporter reported one recall event for the one
observed invocation, one unattributed event, and an estimated 5,098
retrieved output tokens. It reported `measurement_complete: false`.
The estimate agrees with the checked byte-derived formula, and the
unattributed event remains outside per-command savings claims.

### Mac Antigravity candidate tool boundary

The installed Mac Antigravity 1.5.22 profile ran the same explicit
workspace-local candidate search on Hydrogen High with the terminal
sandbox active and an invocation-only allow. The native terminal event
presented 2,225 bytes and emitted a recall ID. Host recovery from the
same isolated database matched all 20,437 independently captured bytes
with SHA-256
`455261febd0c59dda1513ff079d86ab7ef3297173a11c4d7608c96c1691c1dc9`.

The model also issued a Git status call. The outer result reported
`ERROR` and exit 3, so this verifies the candidate terminal and recall
path only. It does not qualify the complete headless model turn.

The follow-up used a disposable directory without Git metadata and the
same workspace-local binary, sandbox, model, and one-command allow.
It completed one native terminal call, returned the exact expected
answer, reported `SUCCESS`, and exited zero. Host-side full recall
matched all 20,437 bytes from the independent capture at SHA-256
`5176fcd19320ffb9b3cc3255b8e15c55fd09f71fa02f2bc1f036b22e2e2bc910`.
This closes the explicit Mac model-turn check for the candidate while
the automatic interception boundary remains unsupported.

### Ubuntu scheduler-backed Codex candidate

A disposable Ubuntu gateway used a private copy of the approved
credential-free Codex profile with only the RTK executable replaced.
The candidate executable matched the doctor-verified OSS 1.3.0
archive. The live subscription and existing restricted provider relay
served scheduler run `84ba53c6-d53e-4b3c-b334-5bc6e0f9b881`.
It passed in 103.1 seconds with exit zero. The native graph and
Context Mode results, RTK preview, concealed diagnostic, and full
recall all passed. The full recall hash matched 12,555 independent
stdout bytes at
`f202b033570b3d133ad78d471259e093ff14cc209e4b361808e6b255918496c1`.
The host graph receipt matched and the disposable Git remote stayed
at its seed commit. The profile copy, detached checkout and transient
graph index were removed. The persistent gateway kept PID 3138620
and its original 1.2.1 profile.

### Native OpenCode child inheritance

The Mac OpenCode 1.19.4 profile on the approved LiteLLM DeepSeek Flash
route passed a delegated candidate canary. A disposable project denied
parent Bash and scoped the child to one literal read-only search. The
parent called Task once and returned the exact fixture answer. The
native session database bound one child to that parent and showed one
Bash call at exit zero.

The inherited RTK plugin invoked the archive-verified OSS 1.3.0 pipe
filter once through a process-local shim. It presented 989 of 20,437
bytes in 269 ms. Recovery matched independent stdout, SHA-256
`b2e732fde88da53cf4751a4427bff0ee5a95d41b779cdfb63cd89b418e934e91`.
The disposable project was removed. This verifies child inheritance on
the installed Mac route, with the managed pin still at 1.2.1.

### Persistent Ubuntu Codex profile promotion

The dedicated Ubuntu graph gateway was idle and passed authenticated
health before its credential-free Codex template was copied. The new
template differs in the RTK executable, which matched the verified
OSS 1.3.0 archive. The unit selected the new profile and passed
authenticated health at PID 3247296. The prior profile and private
harness backup `graph-harness.pre-rtk-1.3.0.arA1MP` remain available.
The general gateway and relay retained their PIDs, and the shared RTK
link still selects 1.2.1.

The persistent scheduler canary `37147b96-2f8e-4248-9913-ab20fa54cc40`
passed in 134.07 seconds. The full recall report matched 12,555
independent bytes at SHA-256
`06113ad160b5467e472b8320d0c7220fef776441195e8717f58c33daeea3adfc`.
The disposable remote retained its seed, and the host projector matched
the admission and terminal receipts. It counted one explicit eligible
search out of 16 native command completions. A collector kickstart
submitted one new trace. The first Cloud read timed out and the retry
returned observation `506d407ae00fb161` with all six command counters
and five provider usage fields matching.

### Native OpenCode loopback permission and recovery checks

On Ubuntu, Legion and OMEN, the staged launcher ran one eligible Bash search
with the existing OpenCode 1.19.5 executable and a process-local RTK OSS
1.3.0 binary. All three presented 1,929 of 33,092 bytes. The one recovery
artifact per host matched independent ripgrep stdout with SHA-256
`b31ae23581f86d265f561e1fb969a53c9faaed5ced11b5d2fd7f3251f3454a95`.
With the matching native rule set to ask, all three rejected the call
without approval and produced no recovery artifact. Explicit native deny
also rejected the call on Legion and OMEN. These used isolated profiles
and a loopback provider. The shared pin and registered worker settings
were outside the test.

The same three native OpenCode runtimes also passed an exact-output
check with `git status --porcelain=v1 -z` and an untracked Unicode
filename. The fixture Git worktree was separate from the disposable
profile home. OpenCode returned all 22 bytes, including the NUL
terminator, matching independent Git stdout at SHA-256
`dfe05335a8d02c5b8b6d737077a0ebe44ad15cb940bc5bbcc40dbff8a20c6658`.
Each receipt classified the result as exact and no recovery artifact
was written.

The authenticated OpenCode loopback server on each of Ubuntu, Legion
and OMEN also exercised native one-time approval. Each server reported
one pending Bash permission matching the fixture command. No matching
recovery artifact existed before the `once` reply. After approval,
the session recorded one completed Bash part with a filtered receipt
and one byte-identical recovery artifact. Each result presented 1,929
of 33,092 bytes, with the ripgrep digest recorded above. The runs used
the process-local candidate and no production provider or Paperclip
dispatch.
