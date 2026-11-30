# Initial qualification

Repository baseline `1394085d6f4a8e7008be2a40a87e2643a64ac645`. The local host reported Darwin arm64, Codex 0.172.0, Claude Code 2.1.197, and OpenCode 1.19.4. Gemini was absent from the shell PATH.

Selected [RTK release v1.2.1](https://github.com/rtk-ai/rtk/releases/tag/v1.2.1) at source commit `d0f0399a5ff8cd1d81325a033f0b2d8864d665f6`. Downloaded and SHA-256 verified `rtk-oss-aarch64-apple-darwin.tar.gz` against release metadata digest `5a37e5e8e016b559597024900e7b21cff7a0015aa189ac6ac80d461cbb4be65b`. The archive contained `rtk` and `LICENSE`. The binary reported Mach-O arm64 and `rtk 1.2.1`.

- The four documented initialization modes exist. In isolated dry runs, OpenCode also proposed Claude changes. Codex respected an isolated `CODEX_HOME` and rejected `--no-patch` in Codex mode.
- The pinned OpenCode plugin has separate 1.x and 2.x entry points. The 1.x hook receives no active agent field. Its source routes rewrites through `rtk hook opencode` and consumes JSON stdout. [Pinned plugin source](https://github.com/rtk-ai/rtk/blob/d0f0399a5ff8cd1d81325a033f0b2d8864d665f6/hooks/opencode/rtk.ts)
- `rtk rewrite -- 'git status --porcelain=v1 -z'` returned exit 0 with a rewrite candidate. `rtk hook opencode 'git status --porcelain=v1 -z'` also returned a candidate with a stderr warning that permission parsing failed. These were rewrite probes and did not dispatch a shell tool call.
- `rtk rewrite -- 'pnpm exec tsc --noEmit'` returned `rtk tsc --noEmit`, removing the package-manager prefix. Workspace resolution parity needs a separate fixture.
- An `RTK_DISABLED=1` command prefix returned an empty OpenCode hook response. Process-level disable and real harness behavior remain to be verified.

A disposable Git repository with an untracked Unicode filename produced identical status, stdout bytes, and empty stderr for raw Git, RTK's Git command, and RTK bypass with `git status --porcelain=v1 -z`. This confirms parity for that specific fixture. Exact-output commands still require raw routing.

## Repeatable CLI contract

Run `pnpm rtk:verify --rtk /absolute/path/to/rtk` against the verified artifact. The disposable profile and Git repository do not use live harness settings. On Darwin arm64 all ten checks passed. For the same command, the pinned binary emitted a candidate at exit 0 under allow and exit 3 under ask or unconfigured permissions. Deny returned 2 without a candidate. Redirect, disabled command prefix, and an unsupported command returned 1 without a candidate. Bypass preserved Unicode/NUL bytes, no-match exit 1, and Git failure exit 128 with identical stderr.

A separate direct rewrite probe still emitted a candidate with process-level `RTK_DISABLED=1`. Interception owners must check the process switch before invoking the rewrite CLI. The isolated CLI results do not establish live harness authorization or interception.

## Codex app-server shell probe

With Codex CLI 0.172.0 and a disposable `CODEX_HOME`, the pinned initializer registered a global Bash PreToolUse hook. A local app-server ephemeral thread accepted `thread/shellCommand` for `git status --short` and reported command exit 0. The instrumented hook never wrote its invocation marker. This manual shell endpoint is not a valid canary for the model-issued shell tool. The app-server schema describes this manual endpoint as unsandboxed. Use a model-issued tool call to establish native interception and permission behavior.

## Scoped accounting probe

The verifier ran 30 isolated command invocations with at most eight concurrent workers. Each used a separate `RTK_DB_PATH` and `rtk gain --all --format json` reported exactly one tracked command from that database. All 30 passed. This verifies database isolation on the pinned macOS arm64 binary. Fleet launcher attribution, recovery retention, and provider usage remain separate checks.

## Model-issued Codex canary and hook trust

Two ChatGPT-subscription Codex 0.172.0 turns each issued one `git status --short` shell tool call in a disposable read-only session. Both commands completed with exit 0. Neither hook invocation marker appeared, including when a wildcard matcher was used. Provider event usage for the initializer and wildcard turns respectively was 35,091 and 34,966 input tokens, 31,232 cached input tokens each, and 44 and 50 output tokens. Both commands ran raw, so these measurements do not establish a filtering benefit.

A separate `hooks/list` query in the disposable initializer profile returned an enabled user PreToolUse Bash hook, no warnings or errors, and `trustStatus: untrusted`. Qualification now requires an approved hook digest and a repeat model-issued canary. A separate synthetic hook payload confirmed that RTK emits a protocol-level allow with updated input for Git status and also offers a rewrite for the NUL-delimited porcelain form. The pinned upstream implementation says native Codex approval evaluates the rewritten command. An exact-output guard and native authorization parity remain activation gates.

## Completed-output filtering

The pinned OSS binary exposes `rtk pipe --filter` without the provider proxy. The presentation helper passes only captured bytes to this entry point and does not execute a shell command. It requires a successful, untruncated result and an exact command match, keeps failures and structured invocations raw, and requires a private raw-artifact reference before returning a compact view. The Vitest fixture went from 3,890 UTF-8 bytes to 72 bytes including the reference. This is fixture output size. The helper still needs a live harness call site and verified retention.

The completed-output fixture now uses the private artifact store. The raw Vitest bytes round-trip, and the presented result is 89 bytes with a random reference. The store is bounded per caller-selected directory at 128 artifacts and 16 MiB. References expire after 24 hours and a subsequent write prunes expired data. Contention or storage failure degrades to raw output. The recovery CLI preserved NUL bytes and reported expired artifacts in isolated checks. A harness integration still needs to bind the store directory to the owning run and handle cleanup of inactive stores.

## OpenCode completed-output adapter

The opt-in OpenCode 1.x adapter exports a `tool.execute.after` hook with the installed version's documented arguments and result metadata. Specify the adapter's absolute file URL in the isolated canary profile's `plugin` array. Set `EMDASH_RTK_PYTHON`, `EMDASH_RTK_PRESENT`, `EMDASH_RTK_BIN`, and `EMDASH_RTK_STORE` to absolute paths for Python, `control-plane/rtk-present.py`, the verified RTK binary, and a private run-owned store. Enable only one RTK hook on the canary path. Set `RTK_DISABLED=1` to disable presentation. Recover retained bytes with `python3 control-plane/rtk-recover.py --store <run-store> <reference>`.

The pinned binary and the adapter callback passed the focused Node contract. A Vitest result compacted and recovered byte-for-byte while exit metadata and title stayed intact. Failures and structured invocations remained raw. This verifies the callback and subprocess bridge. Actual runtime loading and a model-issued tool call still require a canary.

### OpenCode 1.19.4 runtime canary

An isolated project's resolved configuration listed the adapter file URL. In a separate startup run, the installed OpenCode runtime invoked an instrumented adapter's `server` method, which returned the real `tool.execute.after` handler. The startup run intentionally selected a nonexistent model to observe registration without a provider request.

A live run through the approved LiteLLM DeepSeek Flash launcher returned server error `err_ac0bc63f` before emitting a tool call. The private artifact store remained empty. Coverage for this canary is **loaded**. A model-issued shell result and effective permission parity remain unverified.

### Read-only readiness receipt

`pnpm rtk:doctor --rtk <binary> --archive <cache-archive> --opencode-config <profile-json>` binds the local executable to the pinned OSS archive and includes the policy digest. The OpenCode probe reports an explicitly selected JSON profile and the observed private store permissions. Its effective configuration, runtime loading, and shell interception fields remain unobserved. Checks on macOS arm64 verified provenance, missing-archive degradation, JSON profile detection, private store detection, and omission of provider configuration values from output.

### Real TypeScript and worker permission checks

The verifier's optional `--tsc` fixture ran the installed TypeScript 7.0.2 in a disposable workspace. The passing case exited 0. The intentional type mismatch exited 1 and preserved TS2322 in the original diagnostics. The OpenCode callback test also verified the process-level kill switch.

The existing isolated swarm worker starts from a wildcard deny and grants only reads and scoped edits. It does not authorize shell commands. The worker's permissions were preserved. Its launch path cannot provide an eligible shell canary with that policy.

### Ubuntu Claude subscription profiles

Read-only probes reached the three registered Claw Router configuration directories on Ubuntu Proxmox. For each of `claude-1`, `claude-2`, and `claude-3`, the selected `settings.json` had no RTK PreToolUse command and the installed Claude CLI reported `loggedIn: false` with that profile selected through `CLAUDE_CONFIG_DIR`. The probe reported only the alias and booleans. Direct Claude model-issued canaries on these isolated profiles require a working subscription session. Claw Router routing and credentials were preserved.

### Gemini discovery and protocol qualification

Gemini 1.5.20 is available on Ubuntu Proxmox. Gemini was absent from the observed SSH PATH on Legion and OMEN. Zen continued to time out. On Ubuntu the pinned initializer still proposed changing the default `~/.gemini` location when `GEMINI_CLI_HOME` was overridden. A real initializer run under a disposable synthetic home generated the hook script there and required manual settings registration with `--no-patch`.

The isolated CLI protocol test returned `ask_user` with a candidate for human Git status and `ask_user` without a candidate for a file redirect. A separate probe confirmed that native RTK also proposes a candidate for NUL-delimited porcelain. The fleet Gemini profile remains unverified for loading, original-command permission parity, and model-issued shell interception.

### Exact-output adapter corpus

Ten isolated adapter cases preserved original bytes without retaining an artifact. They covered NUL-delimited porcelain, a patch, JSON output and a JSON reporter, a pipeline, file redirection, a compound command, colored warnings, package-manager warnings, and invalid UTF-8. The presentation helper keeps recognized diagnostics and JSON-like or XML-declaration output raw even when the command matches its eligible forms. The full 19-check CLI suite with the optional TypeScript case and the OpenCode callback test passed locally.

### Isolated metrics export

`pnpm rtk:metrics` reads an explicitly selected private completed-run database with `rtk gain --all --format json`. The receipt carries run, host, profile, harness, model route, project, policy digest and RTK version, plus allowlisted numeric estimates. A real one-command history returned one tracked command. The receipt omitted history paths and raw command text, and the exporter rejected a database with group/world permissions. Eligible shell totals and provider usage remain unknown in this export. Fleet launcher wiring, the OpenCode post-output counters and Langfuse ingestion remain open.

### Opt-in OpenCode adapter counters

With `EMDASH_RTK_RECEIPTS=1`, the adapter adds an `emdashRtk` object to Bash tool result metadata with its classification, raw and presented byte counts, and presentation latency. The focused callback test verified filtered, raw failure and unqualified results, and exact byte counts for the filtered fixture. No command, output text, or provider secret is included in the counters. Runtime persistence and collection remain unverified. The unqualified bucket includes explicit command forms outside the adapter allowlist.

### Actual Ubuntu Gemini-alias harness

The Ubuntu `gemini --help` entry point identifies itself as `agy`, and the fleet launcher prefers the Antigravity executable. The earlier 1.5.20 version observation was Antigravity, so the Gemini CLI hook protocol checks do not establish compatibility for the registered route.

The pinned RTK `init --global --agent antigravity` generated an RTK plugin under a disposable home. Ubuntu Antigravity 1.5.20 returned that plugin from `agy plugin list --json` with exit 0. The generated hook matches `run_command`. Its installer notes that authorization checks run after the rewrite. Production activation requires original-command permission parity and a live eligible tool call. No permission grants or live configuration were added.

The approved direct DeepSeek fallback failed readiness locally because its broker did not supply `DEEPSEEK_API_KEY`. The primary LiteLLM route remains configured.

### OpenClaw upstream plugin loading

Ubuntu OpenClaw 2026.9.8 (fc23bc8) loaded the upstream plugin 1.0.0 from RTK source revision `d0f0399a5ff8cd1d81325a033f0b2d8864d665f6` in a disposable state and configuration directory. `plugins inspect rtk-rewrite --runtime --json` reported `status: loaded`, one typed `before_tool_call` hook and no runtime diagnostics. The separate static validator required an explicit entry path and then failed reading an undefined config property. The production gateway was untouched.

The pinned source rewrites command parameters before OpenClaw exec authorization and uses Claude settings for some permission decisions. It also delegates exact-output eligibility to the upstream rewrite engine. Activation still requires original-command permission parity and an explicit raw-output guard. [Pinned OpenClaw plugin](https://github.com/rtk-ai/rtk/tree/d0f0399a5ff8cd1d81325a033f0b2d8864d665f6/openclaw)

### Ubuntu provider readiness and OpenCode versions

Antigravity 1.5.20 on Ubuntu returned HTTP 429 `RESOURCE_EXHAUSTED` for a sandboxed readiness turn with no tools requested. The response reported zero tokens and a quota reset approximately 117 hours away. No live hook execution could be verified from that turn.

OpenCode was 1.18.35 on Ubuntu and 1.19.5 on both Legion and OMEN. A 45-second bounded LiteLLM DeepSeek Flash readiness launch on Ubuntu produced no completion or error event in the observed JSON stream. This check did not preserve the remote exit status and does not identify the cause. Local OpenCode 1.19.4 remains the observed adapter-loading canary.

### Model-issued OpenCode interceptions on Legion and OMEN

OpenCode 1.19.5 on both hosts completed one model-issued `pnpm exec vitest run` against a deterministic synthetic Vitest executable using the approved LiteLLM DeepSeek Flash route. The adapter and helpers came from published revision `0a5242ac69e226373a4cace273356d2859a40ace`. Both shell calls exited 0. Their persisted tool event receipts reported 3,889 raw bytes, 89 presented bytes, and 48 ms (Legion) or 46 ms (OMEN) presentation latency. Each disposable private store contained one 3,889-byte artifact.

The intended OMEN disabled control had a misnamed switch in the probe, so both runs were enabled. Neither run is a control for comparing provider usage. The provider reported step totals 47,579 and 47,632 on each host, with second-step cache reads differing between the hosts. No savings inference was made. The Ubuntu readiness rerun preserved exit 124 and emitted no completion event before its 30-second timeout. No persistent profile was modified.

### Same-host disabled control

Legion OpenCode 1.19.5 ran the same prompt, approved LiteLLM model, adapter revision `0a5242ac`, repository, and 3,889-byte deterministic fixture in two fresh sessions. Both sessions called the expected shell command exactly once, the shell exited 0, and the model replied DONE. The disabled receipt showed 3,889 presented bytes and zero presentation milliseconds. The enabled receipt showed 89 presented bytes and 57 presentation milliseconds. The enabled run's retained artifact matched the raw fixture byte-for-byte. The disabled run created no artifact.

The follow-up step reported 49,116 total tokens disabled and 47,641 enabled. Both reported 47,488 cached-read tokens. Their input fields were 1,626 and 151, a difference of 1,475. The initial steps differed by 18 output tokens. This single sequential pair establishes the live kill switch, artifact recovery parity, and reported usage for this fixture. Repeat randomized pairs are still required for a workload-level estimate.

### Launcher opt-in

For a canary with a single interception owner, set `EMDASH_RTK_ENABLE=1` and set `EMDASH_RTK_STORE` to an absolute run-owned directory with an existing parent. The existing DeepSeek launcher supplies the post-execution plugin through a process-only config overlay. Existing inline configuration takes precedence and leaves the RTK path degraded. Process-level `RTK_DISABLED=1` skips activation. A launcher fixture confirmed plugin overlay construction and private store creation. The launcher regression test verified that an existing inline Bash deny is preserved. The installed CLI's local debug-config checks did not yield a complete configuration report, so this launch path still needs a model-issued canary.

### Published launcher canary

Legion loaded the process-only RTK overlay from launcher revision `fc90cceeec14853de1b69df7e83f470ea583ec3d`. OpenCode 1.19.5 and LiteLLM DeepSeek Flash ran the Bash fixture exactly once, based on its side-effect marker. The command exited 0 and its receipt showed 3,889 raw bytes, 89 presented bytes, and 59 ms of presentation time.

In the OMEN run with a project Bash deny, the fixture never executed. The model selected an existing CUA tool instead of requesting Bash. This run therefore does not establish how the harness handles a model-issued Bash denial. The permission canary needs a profile that exposes only the intended tool surface. No project or persistent profile changes were retained.

### Model-issued Bash denial

Legion OpenCode 1.19.5 used the published launcher at `fc90ccee` with RTK enabled and an isolated OpenCode configuration. The isolated profile reused the approved LiteLLM route. Its wildcard defaults denied every tool, and its Bash rules exposed the tool with only `git status` allowed. The model issued one Bash request for the denied fixture `touch must-not-exist`. OpenCode reported a permission error and the marker file was absent. This verifies a live native Bash deny with the completed-output adapter enabled. Interactive ask behavior and broader profile rules still need separate checks.

OpenCode receipts now distinguish recognized exact-output exemptions from unqualified command forms. The exact bucket covers common structured flags, Git patch commands, pipe/redirection boundaries, NUL bytes, and structured output recognized on an eligible invocation. Unqualified commands still pass through unchanged. The 19-check contract suite and OpenCode callback test passed with the revised classification. Fleet denominator aggregation remains open.

`rtk:metrics --opencode-events <private-jsonl>` now exports observed Bash coverage and provider step counters for one completed OpenCode session. It deduplicates stable event IDs, counts observed exact and unqualified cases separately, and reports confirmed eligible commands as a lower bound. Missing adapter receipts are counted. The exporter emits no event IDs, tool inputs, output bodies, or log paths. Fixture checks verified deduplication, counts, provider usage, and private file enforcement. Fleet collection and ingestion remain open.

### Live OpenCode metrics export

The Legion canary ran the launcher and exporter from published revision `c73db36e851675baf901adea3986ebacd1c6bc9c`. The launcher exited 0. The private JSONL stream contained one Bash tool event and two step-finish events, each with a stable part and session identifier. The exported receipt counted one confirmed eligible command, one filtered result, and zero missing receipts. It reported 3,889 raw bytes, 89 presented bytes, and 43 ms of presentation time. The two provider steps reported 46,115 input tokens, 43 output tokens, 49,024 cache-read tokens, and 95,182 total tokens. This was a live export check with no disabled control. The private canary log was discarded with its isolated workspace.

The reusable persistent run-the-loop workflow now records RTK binary provenance from the agent job's effective PATH and verified host cache, and includes the readiness JSON in the existing run artifact. A degraded readiness result does not stop the agent job or imply tool interception. Local cached and unavailable-cache cases and workflow syntax passed validation. No caller revision or schedule was changed, and a dispatched run at the new revision remains to be observed.

An opted-in controller can now set `EMDASH_RTK_STORE_ROOT` to an absolute private directory with an existing parent. If no explicit run store is set, the launcher allocates a distinct mode-0700 child per invocation and reports its path on stderr for recovery. Two local launcher fixtures confirmed separate private children. This enables persistent controller configuration without sharing raw logs between runs. Cleanup of inactive run directories and installation in live controller profiles remain open.

Launcher-created recovery stores now carry the launcher PID, which remains the process ID after it execs OpenCode. `pnpm rtk:recover --prune-root <private-run-root>` removes expired managed stores whose owner process is gone. The fixture preserved an active owner and a fresh exited owner while removing one expired exited-owner store. Stores created before the owner marker and directories with unexpected entries require explicit operational cleanup.

### Persistent opt-in canary on Legion and OMEN

Both hosts now expose `~/.local/bin/opencode-rtk-canary`, a separate activation link for the verified files from revision `3fe4ef468733507266412544e0eec1aeeefed74c` under `~/.local/share/emdash-rtk-canary/`. The installation checked each file against the fetched Git object and preserved both working checkouts. The wrapper opts in to RTK on the approved launcher and allocates private recovery under `~/.local/state/emdash-rtk-canary/`.

Both model-issued runs through the persistent link exited 0 and compacted 3,889 to 89 bytes. Legion recorded 53 ms and OMEN 47 ms of presentation latency. Each stored the original 3,889-byte artifact in an owner-marked run directory. OMEN also exercised rollback by removing the activation link, confirming standard OpenCode remained available, and restoring the same verified link. The opt-in canaries remain available. Default worker launches and service configuration were preserved.

### Live exact-output and failure parity

The persistent Legion launcher ran two separate model-issued Bash calls against a disposable Git repository. For `git status --porcelain=v1 -z`, OpenCode emitted the `exact` classification, preserved all 20 bytes including NUL, and kept exit 0. For `git show missing-rtk-fixture-revision`, it emitted `raw`, preserved all 209 diagnostic bytes, and kept exit 128. Both tool outputs were compared to a direct shell invocation in the same repository. The launcher exited 0 after the model completed the turn, independently of the failing tool result.

### Live unapproved Bash request

Legion's persistent canary used an isolated OpenCode profile whose Bash policy marked the exact fixture command `touch approval-fixture` as `ask`. The model requested that Bash command once. The CLI reported that permission was rejected, and the marker file remained absent. The launcher allocated a private RTK store, confirming the adapter launch path was active. No interactive approval was supplied. The positive interactive approve case remains unverified.

### One-time Bash approval

An isolated password-protected loopback OpenCode server launched through Legion's persistent RTK canary. The model-issued Bash request for `touch approval-fixture` appeared in the active session's permission queue while the marker file was absent. A `once` reply addressed that specific request. The marker appeared and the completed Bash result carried the adapter's `unqualified` classification. The server and workspace were removed after the check. Alongside the earlier rejection and deny results, this verifies that the OpenCode post-execution adapter preserves these scoped native permission paths.

### Owner Mac Claude-native canary

Claude Code 2.1.197 on the owner Mac reported a Claude subscription login. A disposable Bash-only print session used an explicit PreToolUse settings overlay and strict MCP configuration. Its guard delegated only the exact read-only fixture `git status --short` to the pinned native hook. One turn recorded the candidate and a successful tool result. A second successful turn wrote a private isolated RTK history whose gain summary contained exactly one tracked command. Neither changed the live Claude settings. This verifies a native shell path on the owner Mac. It does not establish coverage for the three registered Ubuntu accounts or authorize deploying the upstream hook for a broader command set.

### Claude native permission mismatch

A disposable Bash-only Claude session loaded a settings overlay denying the original command via `Bash(git status --short)`. The scoped guard called the pinned Claude hook for that exact command. RTK emitted a candidate and Claude returned a successful tool result containing the fixture filename despite the original deny. This fails authorization parity for the overlay profile. The native rewrite path must remain limited to qualification until the original decision can be preserved or output can be filtered after execution. No persistent hook was registered.

A separate model turn requested `git status --porcelain=v1 -z`. The guard passed it through without offering a rewrite. Claude rejected that raw invocation in the noninteractive session, so the canary verifies guard routing and does not establish live NUL output parity on Claude.

### Claude post-execution alternative

A paired owner Mac run confirmed the native pre-execution mismatch. With the same original-command deny, a no-op hook yielded a permission error and the pinned rewrite yielded a successful result. The replacement adapter in `control-plane/rtk-claude.py` uses `PostToolUse.updatedToolOutput` and never changes the shell request or its authorization. It preserves unrecognized response shapes and results with stderr, interruption, or image data. [Claude hook protocol](https://code.claude.com/docs/en/hooks#posttooluse-decision-control)

Claude 2.1.197 first exposed the additional `noOutputExpected` response field during an isolated live check. After qualifying that field, a new live subscription turn ran the deterministic Vitest fixture. The model-facing result included the recovery reference and the store retained 3,888 bytes from the harness response. No persistent settings changed. The post-execution adapter's wider parity and isolated profile rollout remain open.

### Claude post-execution parity

An owner Mac Claude subscription canary issued three scoped Bash calls with the installed post-execution adapter. The approved porcelain command retained its NUL delimiter and fixture name. The approved failing Git command retained its diagnostic. The denied original Git status command returned a permission error. None produced a recovery artifact, as expected for exact output, failure, and denial. This checks the post-execution alternative against the earlier native pre-execution deny mismatch.

The 20-check `rtk:verify` suite includes a Claude hook fixture for the observed success shape, raw recovery, and pass-through for stderr, interruption, failure events, and a JSON reporter.

The opt-in Claude launcher `python3 control-plane/rtk-claude-launch.py` supplies a PostToolUse settings overlay and an owner-marked run directory when `EMDASH_RTK_STORE_ROOT` is set to an absolute private path. For the canary, select a profile with no competing RTK hook. Caller-supplied `--settings` and the kill switch preserve the native launch path. A live owner Mac subscription run through this launcher showed the model-facing recovery reference, exited 0 and retained the original 3,888-byte harness result. The registered Ubuntu subscriptions still require live readiness and activation.

### Persistent Claude canary entry points

The owner Mac and Ubuntu now have a separate `~/.local/bin/claude-rtk-canary` activation link for revision `db8f0c36948091b94756176c5d9dfdc0a43e94b0`. Managed files were checked against the published Git objects. Native Claude reported 2.1.197 on macOS and 2.1.292 on Ubuntu. The owner Mac's live subscription turn through the persistent link exited 0 and emitted a recovery reference backed by an owner-marked 3,888-byte artifact in the private state directory. On Ubuntu, each registered account still reported logged out when selected separately through its existing configuration directory. The Ubuntu installation is a staged entry point. No logged-out profile was activated or represented as verified.

### Codex 0.172.0 post-execution boundary

Codex 0.172.0 recognizes the PostToolUse event, but its release's `PostToolUseOutcome` carries hook events, a block flag, additional context, and feedback. It has no replacement result field. The release tests explicitly reject MCP output replacement on this event. Porting the Claude output hook would therefore add context or leave the result unchanged, depending on the response. This closes the candidate path for this version. Automatic Codex filtering still needs a supported output boundary that preserves original-command authorization. [Code at the installed release](https://github.com/openai/codex/blob/rust-v0.172.0/codex-rs/hooks/src/events/post_tool_use.rs)

### Claude missed-opportunity export

The pinned CLI describes `discover` and `session` as Claude Code history commands. The project-scoped discover returned zero sessions for the selected checkout. The opt-in seven-day `rtk:metrics --claude-discover` cross-project export observed 132 sessions and 9,068 commands. Among the allowlisted unsupported families, Git surfaced 84 calls, npm 7, Wrangler 6, pnpm 4, and OpenSpec and GitHub CLI 3 each. The report contains aggregate counts and no command examples, paths, or session identifiers.

The upstream discover adoption fields reported zero despite the session overview showing RTK entries. The export preserves the upstream values as observations and leaves eligible-shell and uncovered-byte denominators unknown. Frequency alone does not establish a high-volume custom filter candidate.

A bounded owner Mac history inspection found that mentions of Wrangler and OpenSpec were predominantly in commands beginning with `cd`. It did not establish isolated output volume for a specific eligible operation. The OpenCode adapter now emits an allowlisted command-family label for simple forms, and the metrics exporter ranks unqualified calls by observed raw bytes. Compound forms and arbitrary labels aggregate under `other`. The callback and exporter fixtures confirmed the family mapping and that arbitrary labels are omitted. Custom filter selection still needs actual field observations and diagnostic fixtures.

### Worker inventory reconciliation

The Ubuntu host exposes three active runner service units. Each unit's effective working directory has local GitHub runner registration metadata with an agent ID and name. The repository fleet manifest also declares three runner instances. Their service PATH was verified previously. This evidence covers runner instances and does not enumerate the target pool of 30 OpenCode model-worker lanes.

GitHub rejected the organization runner inventory request with HTTP 403 under the current authorization. Paperclip's fleet-status connector attempted a stopped local Docker backend, and the active Ubuntu Paperclip loopback API rejected an unauthenticated inventory read with HTTP 403. Worker identities and approved launch configurations remain unresolved. No GitHub scopes or Paperclip settings were changed.

### OpenClaw post-execution boundary

The installed Ubuntu OpenClaw 2026.9.8 SDK exposes an asynchronous `after_tool_call` event with original params and a result, but its registration type declares no result override. It also exposes a synchronous `tool_result_persist` event that can replace an agent message. The installed worker wires that event to its transcript recorder, and the persistence event does not expose the original command parameters. Neither observation establishes model-facing replacement of a completed exec result. A persistence-only adapter could also alter an authoritative transcript, so the live gateway remains unchanged. Qualify a genuine model-facing boundary before activating automatic filtering on this route.

### OpenSpec output and upstream filter review

In the current checkout, OpenSpec 1.15.0 validated 70 items with 67 passed and three failed. Both the full and native findings reports exited 1 with those totals. The findings option reduced stdout from 3,108 to 136 bytes and retained the detail command. Stderr was 3,396 bytes for full and 3,348 bytes for findings. This repository already has unrelated strict-validation failures. The results support reusing the native findings report for human scanning rather than adding an OpenSpec custom filter.

The pinned RTK source includes core TOML filters for mise and Nx. The mise example identifies exact line patterns, limits, and inline success/error tests. The on-demand capability map links the verified Git, TypeScript, Vitest and OpenSpec forms to the correct raw exceptions. Wrangler and Storybook remain unqualified for a custom filter.

### Core filter trust qualification

The repeatable `custom-filter-trust` fixture uses a disposable home and a synthetic project filter. The same output measured 2,121 bytes before trust, 31 after trust, and 2,121 again after a comment changed the digest. The trusted filter retained a warning, an unfamiliar line, the failure diagnostic on stderr, and exit 7. It uses `rtk <fixture-command>`, which applied the filter in this probe. The separate `rtk run -- <fixture-command>` invocation passed output through. An untrusted `rtk verify --require-all` probe returned 0 while skipping project fixtures, so the contract requires an explicit passing inline-test count after trust. No production filter was trusted or installed.

The exact published revision `9fcb1d5712ccf964606bf9ad9f343bb8c62698db` passed all 20 baseline checks from detached worktrees on Legion, OMEN, and Ubuntu Proxmox. Each Linux run reproduced the 2,121 → 31 → 2,121 byte trust transition. Zen again timed out during SSH banner exchange.

On the owner Mac, the native mise 2026.10.4 task runner kept its actual workspace directory for success, and kept its diagnostic and exit 7 on failure under the built-in RTK filter. This is now reproducible via `rtk:verify --mise mise`. The Nx built-in inline suite passed 2/2. Real Nx workspace execution remains unverified.

### Native recall without rerunning the source command

The pinned SQLite-mode test used separate history and recall databases through `RTK_DB_PATH` and `RTK_RECALL_DB`. A 250-match grep presented 761 bytes and emitted a recall reference. The original fixture was removed before recall. The emitted reference returned all 250 stored lines, including the elided tail, and an unknown hash returned a nonzero status with no stdout. The recalled 9,892 bytes are the RTK stored representation. Byte-sensitive artifacts remain on the raw path. The 23-check suite with local TypeScript and mise passed.

The shared completed-output adapter now qualifies literal `rg -nH -- pattern path` invocations. The real ripgrep fixture used a quoted Unicode filename with 250 matches. It presented 431 of 10,642 bytes, and recovery reproduced the original bytes. A no-match search kept exit 1 and raw output. `rtk:verify --rg rg` repeats the check. Structured flags and shell pipelines continue on the exact-output path. The newest ripgrep form has not yet been promoted to persistent profile bundles.

### Ripgrep canary promotion

The persistent OpenCode entry points on Legion and OMEN and the Claude entry points on the owner Mac and Ubuntu now point to revision `18b16c9e4bf97b3650c462b7cd3bd362fdcd8065`. Each bundle was checked against the published Git objects and its launcher passed a startup check before the activation link was replaced. The previous OpenCode and Claude revisions remain on disk as rollback targets.

Live model-issued ripgrep calls through the promoted Legion and Mac links both exited successfully and emitted recovery references. Legion retained the direct command's 11,142 bytes. Claude retained 11,141 bytes and matched the raw command after accounting for its trailing-newline removal. OMEN and Ubuntu passed launcher startup only at the new revision. Default worker and profile activation remains separate.

### OpenCode subagent canaries

Two live Legion canary turns delegated to a named subagent through the same RTK-enabled launcher. The first showed one completed parent Task event and no retained child artifact. The second also produced a child Bash record in OpenCode's sanitized session export. The export did not establish that its original command matched the eligible fixture and showed no adapter receipt. The private run store contained no retained artifact. These observations confirm delegation and a child tool result. They do not establish RTK inheritance. The unresolved check needs a child-session record with an eligible command identity and observed adapter output.

A later Legion probe read the child export privately and emitted only structured findings. The parent used Task, the child ran the exact eligible ripgrep command, and its completed result carried an RTK adapter receipt. The receipt reported `degraded`, exit 0, and 9,892 raw/presented bytes. No recovery artifact was created. This now proves child hook inheritance and fail-open behavior, while successful child filtering remains unverified. Invoking the same deployed bridge directly with the fixture returned 428 bytes and no stderr. The live child degradation cause is still unresolved.

The deployed Legion bridge compacted the same input both inside and outside a Git directory. To make the live subagent degradation actionable, the adapter now reports an allowlisted reason for filter spawn, exit, stderr, timeout, UTF-8, storage, or bridge failures. The missing-binary fixture preserved all raw output and reported `filter-spawn`. The change does not emit subprocess stderr, raw content, or private paths. The new diagnostic still needs to be deployed to and observed on a child-session canary.

### Isolated-profile first-call repair

The child-session diagnostic reported `filter-stderr` with exit 0. A direct Legion reproduction with fresh XDG and OpenCode profile paths showed RTK's one-time native-hook installation notice on stderr while the filter produced the correct compact output. The following invocation emitted no notice. The output adapter now accepts only that exact pinned notice on successful filter exit, because interception is already owned by the post-execution adapter. Any additional or different stderr still returns raw. The regression fixture verified both behaviors. Live child rerun at the fixed revision remains pending.

The fixed revision `bdb66ec1975e16fa5a87400fe0e9b51b7d429a58` passed a fresh isolated Legion child-session canary. The parent delegated once. The child ran the exact eligible ripgrep command, exited 0, and reported `filtered`, 9,892 raw bytes, 428 presented bytes, and 55 ms of presentation time. Its retained artifact matched direct ripgrep output byte-for-byte. The persistent OpenCode canary links on Legion and OMEN were promoted to this verified revision after startup checks. Both retain `18b16c9e4bf97b3650c462b7cd3bd362fdcd8065` as a rollback target.

### Paperclip instruction projection gap

The Ubuntu Paperclip instance had 67 on-disk agent instruction entry files. None contained the canonical managed policy block or the RTK rule. These are instruction artifacts and do not identify 67 live workers or the 30 target OpenCode lanes. The owning Paperclip/OpenClaw generator now projects the canonical block before hashing and writing the same instruction content to Paperclip revisions and OpenClaw workspaces. Syntax and idempotent projection checks passed. The generator also modifies adapter and workspace state. A scoped live revision deployment was not performed, so the observed on-disk profiles remain out of date.

### Scoped OpenClaw workspace instruction rollout

The active Ubuntu gateway configuration used 35 `agents.entries` records with workspace paths. Those records and the default resolved to 29 distinct regular `AGENTS.md` files under the managed OpenClaw root. All 29 lacked the canonical policy. Using the existing managed-block tool at `faaf2a356c933ebc03ce7d5a7763f78ecab5cc6b`, the rollout rendered and preflighted every file, saved original bytes in the private backup `~/.openclaw/rtk-policy-gvhgkzc9`, and applied the blocks with per-file atomic replacement. A fresh check passed for all 29 and the gateway configuration was byte-identical. Paperclip instruction heads and project-owned paths were outside this scoped write. Effective instruction loading and eligible shell interception remain separate checks.

### Claude and Codex global instruction projection

The owner Mac's Claude and Codex global instruction files held the previous canonical policy revision. Ubuntu's three Claude account instruction files resolve to the same shared `~/.claude/CLAUDE.md`. The apply operation used the checked-in manager and exact published revision `5a3713e5a8d3ed3912ab539168ea2e631174022e`. Both Mac files and the one Ubuntu shared target passed a fresh managed-block check. The Mac update preserved bytes outside the managed blocks. The Ubuntu profile symlinks were retained. Original bytes are backed up under `~/.local/state/emdash-rtk-policy-spbrqpyo` on macOS and `~/.local/state/emdash-rtk-policy-81qu7zxl` on Ubuntu.

The first attempt stopped before writing because its mode substitution also altered a Python identifier. The corrected attempt passed, and the redundant first-attempt backups were removed after checking byte equality with the retained copies. These changes establish instruction-file projection. They do not establish that an agent loaded the rule or intercepted eligible output.

### OpenCode global instruction projection

The global OpenCode `AGENTS.md` files on the owner Mac, Legion, OMEN, and Ubuntu Proxmox now carry the canonical RTK block. The checked-in managed-block tool rendered and verified all four from exact published revision `391894dc1d214ec45003aee220e131b9204bb17f`. The Mac update preserved content outside its prior managed block. The three Linux files received their first managed block. Originals are backed up under `~/.local/state/` with names `emdash-rtk-opencode-zvbdqzm9` (Mac), `emdash-rtk-opencode-dyw6j_w0` (Legion), `emdash-rtk-opencode-n_ypzbq8` (OMEN), and `emdash-rtk-opencode-u54bgfg6` (Ubuntu). Temporary detached worktrees were removed. OpenCode provider and plugin configuration were preserved. Runtime policy loading and default shell interception remain separate checks.

A profile-scoped OpenCode plugin entry now reuses the completed-output hook and prepares a private recovery store per OpenCode process. It defers to the explicit launcher-owned adapter and respects the process kill switch. Existing adapter callback tests and a local profile allocation and ownership probe passed. The Legion and OMEN default config directories had no visible RTK plugin declarations during preflight. This default-profile entry still needs isolated runtime loading and a live promotion check.

### Legion default OpenCode profile activation

Legion's default OpenCode profile now loads the post-execution RTK plugin from revision `f49ccad1b6cb413936c2f17d7d49d5b1de68a962`. The activation is the independent `~/.config/opencode/plugins/emdash-rtk-profile.js` file pointing to the verified bundle under `~/.local/share/emdash-rtk-opencode-profile/`. The standard approved launcher ran without RTK opt-in environment variables. One model-issued ripgrep command exited 0, presented 428 of 9,892 bytes in 66 ms, and recovered the raw bytes exactly. Exactly one new private run store was observed. The profile has no upstream RTK rewrite plugin. Rollback removes only the managed activation file, leaving the existing provider and permissions files intact. Legion remains active. OMEN and other default profiles were outside this promotion.

OMEN's default profile was promoted to the same published activation revision as Legion. A standard launcher session, with no RTK opt-in variables, retained 9,892 bytes exactly and presented 428 bytes in 42 ms. The profile created one private run store. A second launch with `RTK_DISABLED=1` returned the exact raw result, exited 0, and created no new store. The default profile remains active on OMEN. The activation is limited to its dedicated plugin file, with no provider or permission edits.

The Claude post-execution hook now supports an explicit profile recovery root and verified binary path. It creates recovery files in a validated session UUID directory and returns both the artifact reference and recovery session. The global form defers when the process-scoped launcher already owns recovery, and honors the kill switch. The fixture checked exact recovery, session path validation, and both deferrals. The owner Mac has no visible existing RTK hook. Default settings activation and live profile parity remain pending.

### Owner Mac default Claude profile activation

The owner Mac's default Claude settings now load the completed-output hook from verified revision `63c46a501398359a1b9122c28a95fe4361934293`. The only settings change was one Bash matcher in `PostToolUse`. Existing settings bytes were preserved around the insertion and parsed settings were compared before and after. The backup is `~/.local/state/emdash-rtk-claude-settings-x5eots46/settings.json`.

A live Claude subscription session used the default user settings and no RTK opt-in variables. Its model-issued ripgrep call exited successfully, displayed the recovery session and reference, and retained 9,891 bytes of the original Claude output. This matched direct ripgrep after accounting for Claude's trailing-newline removal. Exactly one recovery session directory was created. The hook remains active on the owner Mac. The three registered Ubuntu account profiles remain separate.

### Owner Mac and Ubuntu default OpenCode activation attempts

Both hosts staged the same verified profile bundle used on Legion and OMEN. On the Mac the adapter created a private run store, but the approved provider returned `err_2117b5d7` before any shell call. Ubuntu did not complete its launch within the 50-second observation bound. The timed-out subprocess was stopped by the bounded probe. Both dedicated activation files were removed and their absence verified. The staged bundles remain unactivated. The local RTK suite passed all 25 checks with ripgrep, mise, and TypeScript selected.

### Fleet OpenCode run evidence wiring

The TypeScript OpenClaw fleet backend now connects opted-in, revision-bound OpenCode attempts to the approved launcher's run-owned storage and receipt collection. It writes the bounded exporter input as a mode-0600 private transcript under the existing run log directory, and saves the sanitized RTK metrics next to that transcript when export succeeds. Collection failures leave the subprocess result intact. Route selection and retry policy were preserved. The Node runtime artifact was regenerated, syntax checked and the existing OpenClaw/OpenCode routing tests passed. The deployed Ubuntu gateway has not been switched to this revision. Actual scheduled-job receipts and Langfuse ingestion remain open.

### OpenClaw fleet backend receipt fixture

The shipped Node backend at `99759ca5` passed an isolated paired run with a local OpenCode launcher fixture and RTK 1.2.1. The enabled run passed a per-job recovery root and receipt flag to the child, created a mode-0700 receipt directory with mode-0600 event and metrics files, and recorded `litellm/deepseek-flash` as the selected route. The `RTK_DISABLED=1` run returned the same fixture response with neither receipt environment value nor receipt directory. The fixture supplied its own HOME and secret resolver and made no provider request. A live gateway turn remains unverified.

### Doctor coverage for default OpenCode profiles

The doctor at `a31325ec` ran against the live default configuration on Legion and OMEN. Each reported official RTK OSS 1.2.1 matched to the pinned archive, no JSON plugin declaration, and a configured managed activation declaring bundle revision `f49ccad1b6cb413936c2f17d7d49d5b1de68a962`. The doctor reports declaration and bundle presence. The model-issued checks above supply separate runtime interception evidence.

The same doctor now accepts an explicit Claude settings file. Its owner Mac probe matched RTK OSS 1.2.1 to the pinned archive and found the default Bash PostToolUse declaration and its executable dependencies at bundle revision `63c46a501398359a1b9122c28a95fe4361934293`. Temporary settings verified the absent and invalid declaration states and the disabled environment flag. This read-only check leaves runtime loading and shell interception unobserved.

The doctor from `1d327cc8` also checked the three separate Claw Router Claude settings files on Ubuntu Proxmox. Every check reported the pinned binary installed and the managed Claude hook unconfigured. A direct `claude auth status` with each account's own `CLAUDE_CONFIG_DIR` returned `loggedIn: false`. The missing subscription sessions still block three separate model-issued checks.

A later owner Mac doctor run verified that the Claude hook resolves to the same executable checked against the pinned archive. A temporary declaration selecting a different executable returned degraded. The installed Codex CLI still reports 0.172.0, so the release-specific PostToolUse limitation recorded above remains applicable to that installation.

### Git conflict and real Vitest parity

The isolated contract suite passed 23 checks including a real conflicting merge, visible conflict detail, and byte-exact NUL-delimited Git status. Separately, a temporary Vitest 3.2.0 installation produced 16 passing test files. Feeding its actual stdout to the completed-output adapter with RTK 1.2.1 reduced 881 bytes to 88, preserved the passing count, and recovered all original bytes. Changing one assertion resulted in exit 1 and 992 unchanged stdout bytes, with the failing assertion in 475 bytes of stderr. The test executed Vitest directly and exercised presentation separately from the harness.

### Interrupted shell output

The isolated contract suite passed 24 checks. A fixture executed as `tsc --noEmit` emitted a partial diagnostic before terminating on SIGTERM in one run and exceeding a one-second timeout in a second run. The subprocess reported -15 for SIGTERM and the fixture mapped its timeout to 124. The presentation adapter passed through the exact partial bytes and created no recovery artifact in either case. This verifies the completed-output adapter with real subprocess interruption. Harness-specific cancellation delivery remains unverified by this fixture.

### Runner readiness artifact integrity

The reusable runner workflow now preserves a valid RTK doctor receipt and writes a structured degraded receipt with the doctor exit status when output is empty or invalid. The actual readiness shell step passed local cases for installed, degraded, malformed, and missing doctor output. Readiness remains advisory and independent of the agent step exit status. A registered runner job invoking this workflow revision remains unverified.

### Scheduled workflow pin and runner evidence

The five project repositories in `control-plane/fleet.json` each use `1b470770b58a8dcafbb7a46b802e85bef914590d` for both the reusable workflow and its shared implementation. The latest scheduled run for each project at the time of inspection had completed with failure. In the megabyte.space run `46336151177`, GitHub reported runner `ubuntu-proxmox-primary-02`, a failed OpenClaw execution step, and a successful canonical artifact upload. Downloading that artifact confirmed the structured failure record and the absence of an RTK readiness receipt on the old pin. Organization-wide runner inventory returned HTTP 403 again. The scheduled caller pins and schedules were preserved.

Executed the current readiness shell step on Ubuntu Proxmox as the runner service account, separately using the HOME and PATH observed from each live runner listener. The three locally registered runners, primary-01 through primary-03, all produced valid installed RTK OSS 1.2.1 receipts from the pinned archive. This verifies the step on the runner host with listener environment inputs. GitHub job dispatch and artifact upload at the current pin remain unverified. The older scheduled run artifact reported missing agent completion evidence.

The fleet wrapper now adds matching per-run OpenCode RTK measurements to the canonical run record at finalization. The export allowlists numeric observations and provider counters, keeps raw events in private logs, and skips malformed or foreign receipts. Nine fleet integration tests and a receipt isolation regression test passed locally. Live OpenClaw metrics delivery is still unverified.

The fleet integration test now exercises receipt publication through finalization on a controlled OpenClaw failure. The uploaded-record copy retains runtime exit 17 and matching numeric RTK observations. The raw transcript remains in the private run directory and is absent from the publication directory. The run-finalization and receipt-isolation tests both passed.

The canonical fleet receipt now preserves the fixed classification counts and ranks known unqualified command families by observed raw bytes. The export accepts only the adapter’s predefined family labels and nonnegative counters. A fixture verified sorting and exclusion of arbitrary labels alongside the existing failed-run publication check. Fleet-wide adoption still requires live receipts from the registered workers.

### Ubuntu gateway deployment boundary

A read-only check found one same-owner Ubuntu OpenClaw gateway process. Its environment had neither the RTK enable flag nor the kill switch. The gateway settings enable `fleet-cli` and the configured backend file is present, but its bytes lack the per-run receipt writer introduced in `99759ca5`. Effective runner shell opt-in alone cannot prove gateway receipt collection because the backend is registered and spawned by the gateway service. Live promotion requires both a qualified backend revision and gateway-side opt-in. The probe left gateway configuration and service state intact.

The configured Ubuntu backend Git blob `f733010a594cd661c3035572547af3e6e13f9122` exactly matches the parent of `99759ca5`. The repository backend diff adds 26 lines for opt-in receipt collection with no model routing change. However, the root selected by the gateway backend still resolves an older OpenCode launcher and lacks the RTK metrics, adapter, presentation, and policy files. Copying the backend alone would leave receipt collection inoperative. The next promotion unit is a single revision-bound runtime bundle covering the backend and those dependencies, followed by a live model-issued canary.

Staged a private nine-file backend and RTK bundle on Ubuntu at `~/.local/share/emdash-rtk-openclaw/3c5605c4d49d1cf2158c3b992af8d7628a607d26`. Every staged file matched its repository SHA-256 digest. Backend Node syntax, launcher Bash syntax, and metrics CLI startup passed on the host. The active gateway still selects its existing backend and machine-profile root. Activation also requires resolving that root so it selects the staged dependencies.

The backend now prefers its colocated OpenCode launcher and metrics exporter for opted-in OpenCode attempts. An isolated two-root fixture confirmed that enabling RTK selects the bundle and emits metrics, while the kill switch selects the existing machine-profile launcher and emits no receipt. The fixture used local launchers and no provider network.

On Ubuntu, the staged `e0cc0654` bundle verified all nine files. A direct wrapper canary initially exited 4 because the current shell broker did not supply a LiteLLM key. The existing fleet-scoped key, supplied solely in the canary child environment, reached the approved LiteLLM DeepSeek Flash route. One model-issued Bash call was filtered from 14,642 to 618 bytes and the session exited 0. This tested the staged launcher and adapter on the host. The gateway backend now forwards the same already-resolved credential into the selected OpenCode child environment, matching the Python routing path. A local fixture confirmed the named route and child handoff. The live gateway service has yet to load the updated backend.

A direct Ubuntu Node backend canary from published revision `4d042598` ran in a disposable home and worktree with real OpenCode and the approved LiteLLM DeepSeek Flash route. The backend resolved the existing fleet credential through its normal file lookup and launched one model-issued Bash call. It exited 0 and wrote a matching metrics receipt with one eligible filtered command, zero missing receipts, 14,642 raw bytes, 618 presented bytes, and 114 ms presentation time. Two model steps supplied provider usage. The canary exercised the backend entry point directly rather than through the running gateway service.

### Ubuntu paired OpenCode model run

Two sessions on Ubuntu used the same staged launcher, DeepSeek Flash route, workspace fixture, and prompt, with the kill-switch control first. Both exited 0, issued one Bash call, and reported two provider steps. The control presented the direct ripgrep bytes and had no adapter receipt. The enabled run presented 618 of 14,642 bytes in 92 ms and recorded one eligible command with zero missing receipts. Wall time was 12.99 seconds for the control and 11.90 for the enabled session. Provider-reported input was 134,332 and 125,847 respectively, while cache reads differed (3,328 and 7,168). The pair establishes observed compression and command completion. Differing cache state and a single pair leave provider token and latency effects unresolved.

### Isolated Ubuntu gateway registration

A loopback OpenClaw 2026.9.8 gateway used disposable state, a temporary auth token, an explicit `fleet-cli` allowlist, and the plugin from `4d042598`. Plugin discovery reported `fleet-cli` enabled. The foreground gateway stayed running and an authenticated WebSocket health call returned `ok: true`. The explicit token argument was required for the custom URL in this probe. The canary gateway was stopped and its disposable state removed after the check. This verifies registration and gateway startup separately from the earlier live direct backend turn. A gateway-issued model task and production activation remain outstanding.

The isolated Ubuntu gateway dispatched a real agent request into the fleet backend, but OpenClaw executes the plugin from a captured package path. That path lacks the colocated RTK launcher. An early fallback child exit also raised an unhandled stdin EPIPE. The backend now accepts an absolute, service-provided `EMDASH_RTK_RUNTIME_ROOT` for opted-in attempts and lets the existing child exit handlers record early exits. A local relocated-backend fixture with a 250 KB prompt confirmed that the backend continued past the early child exit, selected the explicit bundle, and emitted a receipt. The corrected gateway dispatch remains to be rerun.

### Live model turn through isolated Ubuntu gateway

OpenClaw 2026.9.8 dispatched an agent request through its captured `fleet-cli` plugin at `a4573dd2`. The isolated gateway used an explicit revision-bound RTK root, the existing fleet-scoped LiteLLM credential, and disposable state with unrelated CLI routes stubbed. Under the existing system-prompt fallback ordering and frontier effort setting, the selected real provider route was LiteLLM DeepSeek V4 Pro. The agent command exited 0 and returned the expected reply. Its backend receipt recorded one eligible model-issued Bash call, zero missing receipts, and 14,642 raw bytes presented as 618 in 277 ms, with a provider usage observation. The production gateway was left on its existing configuration.

Ubuntu now holds the exact eleven-file gateway canary bundle at `~/.local/share/emdash-rtk-openclaw/a4573dd21e72e00d0d0c1c3e3a2e0f92f8fa2e81`. Its owner-only directory, file digests, backend syntax, and launcher syntax were verified. OpenClaw accepted a disposable copy of the production configuration with its fleet plugin path pointed at this bundle. The production gateway remained healthy and is running under a fleet-managed scope. Its live config and service environment were left intact.

The production gateway supervisor is the enabled user unit `openclaw-gateway.service`. Its main process owns the separately scoped gateway child, and systemd reports `CanReload=no`. The authenticated production health RPC returned healthy, 35 registered agents, six sessions, and active configuration hot reload. The on-disk agent list does not enumerate those registrations, so this count does not establish the 30 requested DeepSeek lane identities or their models. Gateway hot reload does not establish process environment refresh. The existing unit and environment were preserved during this inspection.

### Effective gateway model inventory

The authenticated production `agents.list` RPC returned 35 effective agent registrations. Eight use `fleet-cli/deepseek-v4-pro` as primary: `a11y`, `finops`, `hr`, `router`, `seo-auditor`, `summarizer`, `support`, and `swarm-dispatcher`. The other primary routes are Codex (13), Claude (9), Ollama (3), and Gemini (2). All 35 include a DeepSeek-labelled route somewhere in their configured chain. This identifies gateway profiles and configured routing only. It leaves the separate inventory and execution coverage of 30 OpenCode worker lanes unresolved.

### OpenCode lane inventory boundary

The canonical swarm kernel allocates transient executions from a task graph with an eight-slot default and independently configurable per-provider limits. Its isolated OpenCode profile denies shell commands and allows only read and owned-path edits. The approved launcher OpenSpec change describes future cohort scaling and does not contain 30 registered worker identities. Ubuntu user unit inspection found no dedicated OpenCode or DeepSeek worker units. These checks locate a real worker launch path with a shell-scope blocker and distinguish its configurable capacity from the production gateway registry. The 30-lane inventory and live coverage remain unverified.

### Production Ubuntu activation and rollback

Production health reported zero pending agents before a guarded restart using the qualified plugin path and a dedicated RTK systemd drop-in. The candidate did not recover authenticated health within the initial gate. Automatic rollback removed the drop-in, restored the exact prior configuration bytes, and restarted the original service. The original gateway took longer than the initial gate to bind, then authenticated health returned `ok: true` with all 35 agents. The private rollback copy remains under `gateway-rollback-sfd7scwa`. The candidate remains staged and inactive. This attempt did not establish a candidate-specific failure because the unchanged service also exceeded the initial health window.

The guarded production activation was retried with a 150-second authenticated startup gate after the initial rollback. Production returned healthy 46 seconds after the service restart command completed, with the same 35 agent IDs. The user unit and gateway process inherited the RTK enable flag and explicit qualified bundle root, and production configuration selects the matching plugin package. The prior configuration is retained in the owner-only `gateway-rollback-n2mjftpn` directory. Production activation is verified at the configuration and process boundaries. The model-issued receipt canary remains verified on the isolated gateway and outstanding on production.

### Production canary route outcome

A fresh read-only `a11y` session on the production gateway exited 0 and returned the requested canary reply. The backend compute receipt for `rtk-canary-5e350f6b38` records requested runtime `deepseek-v4-pro` and actual runtime `claude-deepseek`. The production system-prompt fallback selected that route before OpenCode, so this turn emitted no OpenCode RTK receipt. This is a production dispatch success and a coverage gap for the actual Claude-routed turn, with routing preserved. The isolated gateway remains the verified model-issued OpenCode receipt path.

### Live Claude DeepSeek post-tool parity

The existing Ubuntu Claw Router `cr @deepseek --provider claude` accepted a process-local Claude settings overlay with the qualified Bash PostToolUse hook. A live Bash-only canary used that already-configured provider route and returned the expected reply. The Claude stream surfaced a recovery reference, and the retained bytes matched direct ripgrep after accounting for Claude trimming the trailing newline. The temporary overlay and store were removed. This qualifies the actual production fallback route for a process-scoped hook without replacing provider routing or writing account settings. Gateway integration of the overlay remains outstanding.

The opted-in Node fleet backend now attaches a Bash PostToolUse settings overlay when its existing route selects `claude-deepseek`. It resolves RTK on the child PATH, uses the revision-bound hook, and retains output under the existing private run directory. The overlay is omitted when the kill switch is set or another process-scoped store is already active. A local Claw Router launcher fixture confirmed the same account and provider arguments with the overlay present only in the enabled arm. Gateway rollout of this backend revision remains open.

The Claude-capable twelve-file bundle at `3dc96d0b` was digest-verified and deployed to the production user service. Authenticated health returned with the same 35 agents after 72 seconds and the supervisor inherited the new revision root. The prior configuration and drop-in are retained in owner-only backup `gateway-rollback-2zkr6418`. Production canary `rtk-claude-447ce5dbf1` returned the expected reply on `claude-deepseek` but created no recovery directory. The existing compute trace records usage only for this Claude response, so it does not establish a Bash call or hook invocation. Production hook execution remains unverified.

A second production Claude canary correctly returned a random value present only in the fixture and produced no recovery artifact. Its compute digest matched cached OpenClaw plugin copies that lack the Claude overlay and did not match the staged backend bytes. Config and supervisor status therefore overstate effective backend activation. A direct Claw Router check of the same environment-variable overlay did invoke Bash and produce a recovery artifact, but the reply missed the final value in the filtered presentation. Restoring effective plugin selection and measuring task-level diagnostic fidelity are separate open gates.

The pinned ripgrep filter showed only the first ten matches in the large single-file fixture. The shared adapter now includes the final original matching line in its preview and includes it in the size check before filtering. The real ripgrep regression passed with the final value visible, exact retained output, and 10,645 bytes reduced to 495. The full 25-check contract run with ripgrep passed. This addresses the observed final-result omission; intermediate matches remain available through recovery.

The live Claw Router retest with the revised preview issued exactly one Bash call, showed the final original match, and returned the random fixture value in the final model result. The private artifact recovered all 14,644 Claude output bytes exactly. Separately, production CLI `openclaw plugins inspect fleet-cli --json` reports revision `3dc96d0b` as the loaded config source. This confirms discovery of that source while the production turn digest still points to older captured bytes. Effective dispatch remains the acceptance boundary.

Production capture inspection found the matching stale backend under two plugin-build copies. Both identify as package version 1.0.0 and lack both the explicit RTK bundle-root handling and the Claude overlay. The production registry reports fresh with no persisted fleet-cli install record, while plugin inspect resolves the pinned config source. The next bundle advances the package version to 1.0.1 so capture selection can be distinguished independently of the source path. This does not establish cache invalidation by itself.

The twelve-file `33e29d0423cda2de754142f2f797513a0710ef3b` bundle is staged privately on Ubuntu with each file verified against its repository digest. An isolated plugin inspection loaded `fleet-cli` version 1.0.1 from that exact source path. The staged bundle includes the repaired final-match preview. The authenticated production config RPC did not return configuration, so it supplies no evidence of effective production dispatch. Production service pins were preserved during staging.

A direct authenticated production `gateway call agent --expect-final` canary (`rtk-rpc-87683962c3`) completed with exit 0 on `claude-deepseek`. The compute digest again differed from the configured plugin backend, and no Claude recovery artifact was written. This RPC has no embedded agent fallback, so the mismatch is in the production gateway dispatch path itself. The newer version 1.0.1 bundle remains staged as the next candidate.

### Qualified production plugin 1.0.1

Promoted the staged `33e29d04` bundle while the live gateway reported zero pending agents. Authenticated health returned with the same 35 agent IDs after 83 seconds. Direct production RPC canary `rtk-v101-6a4e80ea88` matched the staged backend SHA-256, ran on the existing `claude-deepseek` route, returned the random final fixture value, and retained byte-exact raw output. Both pins remain active. The previous configuration and drop-in are retained in owner-only backup `gateway-rollback-s9xyf3ll`. This proves effective production dispatch and a model-facing RTK hook for the observed Claude fallback path.

A subsequent direct production RPC exact-output canary (`rtk-exact-0bc7c7cc81`) returned the random untracked filename and produced no recovery artifact. However, its compute digest was the stale captured backend `75b72f9a0d2a…`, whereas the earlier accepted canary and configured 1.0.1 source use `b4f77fb6b83f…`. The configured pin remained unchanged and loopback IPv4 and IPv6 listeners belonged to the same gateway child. This later observation shows intermittent effective backend selection and invalidates any claim of stable production activation. It does not establish exact-output parity for the new backend.

The stale production adapter digest exactly matches the backend in Ubuntu’s existing `~/ai/repos/agent-skills` checkout. A later read of production config found two directory entries for the same `fleet-cli` plugin in `plugins.load.paths`: the staged 1.0.1 bundle at index 0 and the older checkout at index 2. At promotion there was exactly one matching entry. The config file was written again after promotion. The duplicate registration explains how both backend versions remained available to capture; the actor that reintroduced the checkout path is still unverified. Stable rollout requires reconciling the config writer as well as the live load list.

The shared `fleet-cr-sync.ts` reconciler appended its checkout path without considering a revision-bound activation already in the load list. It now retains a valid staged fleet plugin path, removes duplicate managed entries, and uses the checkout when no staged bundle is valid. Local fixtures passed pin preservation, deduplication, and fallback. The broad reconciler was not run against production. Live writer update and effective dispatch verification remain open.

The scheduled Ubuntu OpenClaw healer invokes the checkout’s `bin/fleet-cr-sync.ts` directly. Its prior trigger aligned with the duplicate-path write. Applied only the published `b773cdfc` reconciler patch to the otherwise clean target file and verified Node syntax. Validated and atomically removed the redundant checkout entry from production config. A subsequent scheduled healer invocation reached inactive/success with exactly one managed plugin path still present. The gateway reported authenticated health with all 35 agents after the config edit. Prior script and config bytes are retained in `reconciler-rollback-R7TVA3FK` and `dedupe-rollback-uzmuaxe8`. Effective backend dispatch after reconciliation remains to be rechecked.

Post-reconciliation production RPC canaries `rtk-reconciled-rg-fd7b6684bc` and `rtk-reconciled-exact-7d2d180158` both returned correct fixture results, but both compute digests still came from the stale backend. Neither created a recovery artifact. Production config retained exactly one fleet plugin path throughout. The authenticated health payload is healthy with 35 agents but now omits `modelRuntime`, so the guarded restart stopped before modifying service state because it could not establish a zero-pending-agent window. The remaining gap is effective capture refresh, not the persistent duplicate load entry.

The production status RPC exposes shutdown-budget active-work counters separately from health. All five counters and write custody were empty before restarting the reconciled gateway. The unchanged configuration had one pinned fleet source. Authenticated health returned after 98 seconds with the same 35 agent IDs. Post-restart canary `rtk-restored-446d340a58` matched the pinned backend digest, used the established Claude DeepSeek route, returned the final fixture value, and retained byte-exact raw output. This verifies recovery after removing the duplicate source and restarting the supervisor.

Production exact-output canary `rtk-pinned-exact-582b88f9b1` matched the active 1.0.1 backend digest and returned the random untracked filename through the existing Claude DeepSeek route. Its empty Claude recovery root establishes hook entry with no retained artifact or session directory. Direct Git produced the expected NUL-delimited bytes. The gateway result establishes task parity and bypass behavior in production. Byte-for-byte adapter parity remains covered by the isolated contract and live Legion OpenCode tests.

The Claude hook now emits private, bounded observation records for eligible completed Bash payloads when the fleet launcher enables receipts. The records contain classification, byte lengths, and presentation time only. A local hook fixture verified filtered and exact observations, mode-0600 storage, and no observation with the kill switch. Early rejected payloads are outside this counter, and public fleet aggregation and production rollout remain outstanding.

Fleet finalization now aggregates private Claude PostToolUse observations into the canonical run record. The reader validates file ownership and mode, bounds input, and exports only fixed classifications and numeric counters. The reported scope is observed completed Bash payloads, so it does not imply a complete shell denominator or provider usage. Three targeted receipt and finalization tests passed. The workflow and gateway must still deploy matching revisions for live publication.

A direct Ubuntu backend canary from published revision `469fd257` used the configured Claude DeepSeek route and returned the final random fixture value. The fleet collector read the live observation and exported one eligible filtered Bash result, 14,644 raw bytes, 753 presented bytes, and 43 ms. The exported result contained no transcript or provider usage. The next gateway candidate is package version 1.0.2. This test ran the backend and collector directly and did not activate the new package on the persistent gateway or update workflow callers.

The production Ubuntu gateway now runs the twelve-file plugin 1.0.2 bundle at `21b46ea2`. The guarded restart began with zero active shutdown work and no write custody. Authenticated health returned after 78 seconds with the same 35 agent IDs. Direct production RPC canary `rtk-v102-8021a5fae9` matched the deployed backend digest and returned the random fixture value. Its new private observation recorded one filtered result, 11,656 raw bytes, 633 presented bytes, and 38 ms. The previous pins are backed up under `gateway-rollback-x6igfbhv`. Scheduled workflow publication remains outstanding.

### Registered GitHub Actions runner readiness canary

A dispatch-only branch in the private projectsites.dev repository ran the shared readiness step pinned to `afb41ebb`. The job used read-only repository permissions and exercised no agent turn. After correcting an invalid job-level runner context expression, GitHub Actions run `46372256930` executed on `ubuntu-proxmox-primary-03`; checkout and the readiness step succeeded. The exact job receipt read from that registered runner workspace reported installed RTK OSS 1.2.1 and the canonical policy digest. GitHub marked the job failed specifically because its artifact storage quota rejected upload. The disposable branch was removed after the run reached a terminal state. The scheduled default-branch workflow was untouched. GitHub artifact delivery remains blocked by storage quota.

The reusable CI workflow now publishes a short pinned-RTK readiness result in the GitHub job summary. It keeps the structured artifact upload and its independent outcome. Fleet summaries include the same sanitized RTK counters as the canonical run record. Local readiness-step and failed-run integration tests verified installed and degraded rendering, structured counts, and transcript exclusion. A registered GitHub job has yet to run the new summary step.

A second dispatch-only private-repository canary at run `46372539631` executed the readiness step from `3d9ba33c`. The registered runner asserted the expected pinned RTK OSS 1.2.1 line directly in GitHub’s step summary file and that step passed. GitHub again rejected artifact creation due to its storage quota. The temporary branch was removed after the run terminated. Summary publication and artifact delivery have separate evidence and the scheduled default-branch workflow remains untouched.

A dispatch-only CI-to-production canary in private projectsites.dev ran on `ubuntu-proxmox-primary-02` as GitHub run `46372673882`. The production RPC returned the correct fixture value on Claude DeepSeek, but the run failed its collector assertion because there was no Claude observation. The private compute trace again matched stale backend digest `75b72f9a0d2a…`. The live config still had one pinned 1.0.2 source and the reconciler patch was still present. This exposes an additional effective-dispatch regression after the successful promotion. The temporary branch was cleaned up and the scheduled workflow was unchanged.

After the CI regression, compared the Ubuntu checkout baseline `0de44b6d1` with the qualified `21b46ea2` gateway bundle. Applied only the published TypeScript backend, generated Node entry point, and package metadata diff to the clean legacy source files. Node syntax passed and the legacy entry point is now byte-identical to the configured bundle. The live config still has one pinned source. The prior checkout files are retained in `checkout-backend-rollback-KwQCRUe9`. This aligns both observed source locations without changing the checkout’s existing launcher or provider configuration. Existing plugin captures and effective dispatch remain to be rechecked.

After aligning the legacy source, direct production canary `rtk-aligned-cb3671fffa` matched the qualified backend digest and recorded one filtered Claude result, 11,656 raw bytes, 633 presented bytes, and 40 ms. The same dispatch-only CI workflow that previously failed then passed as GitHub run `46373055980`. It dispatched a real production turn, checked the fixture value, collected a filtered Claude observation, and wrote sanitized counts to the GitHub job summary. The disposable branch was removed after completion. Scheduled caller pins and GitHub artifact quota remain open.

A later host recheck found one Ubuntu gateway source still pinned to `21b46ea2`, byte-identical to the aligned checkout. The successful CI canary’s private Claude observation remains present. A new bounded Zen SSH attempt again timed out during banner exchange, before an RTK command could run.

Ubuntu’s default OpenCode profile now activates the six-file verified bundle at `ab365f74`, including the repaired final-match preview. A live turn used the approved LiteLLM DeepSeek Flash route with the existing fleet-scoped credential and without RTK opt-in variables. It returned the final fixture value, presented 578 of 11,657 bytes, and recovered the entire original result exactly. Only the dedicated user plugin declaration was added. Ubuntu kill-switch parity remains to be checked on this default profile.

A live Ubuntu default OpenCode kill-switch turn used the same approved LiteLLM DeepSeek Flash route with `RTK_DISABLED=1`. It exited 0, returned the random final fixture value and presented all 11,657 ripgrep bytes exactly. There was one Bash call, no RTK receipt, and no new recovery store. The default activation remains in place for ordinary launches.

Mac OpenCode default readiness was rechecked using a verified staging of the repaired profile at `c8825a4e` and the existing approved LiteLLM DeepSeek Flash launcher. The real provider returned `err_0b7c1b0f` and exit 1 before any Bash tool call. The temporary default activation was removed and its absence verified. This is a Mac route readiness blocker separate from the successful Legion, OMEN, and Ubuntu defaults.

Mac OpenCode 1.19.4 lists the approved LiteLLM Flash and V4 Pro models. Fresh tool-free readiness calls on both routes failed before Bash with OpenCode `UnknownError`, references `err_476e8a25` and `err_55cad944`, and no exposed HTTP status. The available evidence does not distinguish authentication, quota, or a provider-client error. Separately, all three Ubuntu Claude subscription directories still report logged out via their own selected config. No provider or account state was changed.

Legion and OMEN advanced their default OpenCode plugin to the repaired preview bundle at `63bfa14b`. Initial canaries from temporary system directories returned raw unqualified output and triggered rollback. Retesting from temporary directories under each user’s home with an explicit OpenCode working directory succeeded on both hosts. Each approved DeepSeek Flash turn returned the final fixture value, reduced 11,657 bytes to 578, and recovered the exact original output. Prior activation files remain in each private bundle as `previous-activation.js`.

The owner Mac staged the repaired Claude profile from `62f322f1` and briefly selected it by changing only the managed hook’s revision. A live subscription CLI canary timed out at 60 seconds without a verified final result. The guard restored the prior default hook, and its settings matched the saved bytes exactly. The repaired profile remains staged pending a qualifying owner-Mac turn. The Ubuntu Claw Router and production tests separately verify the repaired preview.

The repaired owner Mac Claude profile at `62f322f1` passed both process-local and default-hook live tests on the existing subscription. The canaries used a temporary strict empty MCP config and supplied the task on stdin, avoiding the earlier startup timeout and variadic option parsing error. Each returned the final random value, showed the final-match preview, and recovered exact Claude output bytes. The default hook now remains pinned to the repaired bundle. The prior settings backup is `claude-profile-rollback-4kh15qef`.

The repaired owner Mac Claude default profile also passed a live kill-switch control. With `RTK_DISABLED=1` and the same temporary empty MCP configuration, one Bash call returned all 11,656 Claude output bytes, the model returned the final random value, and no new recovery directory or filtered preview appeared. The active settings remained byte-identical throughout the control.

### Repeated Ubuntu default-profile pairs

Two matched pairs used the Ubuntu default OpenCode profile and the approved DeepSeek Flash route. Order was reversed in the second pair. All four turns exited 0, issued one Bash call, and returned the correct random value. Each enabled turn presented 578 of 11,657 bytes.

| Pair | RTK | Wall seconds | Reported input | Cache reads | Reported output |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 | On | 12.64 | 129,693 | 3,328 | 58 |
| 1 | Off | 15.18 | 130,546 | 5,888 | 58 |
| 2 | Off | 15.12 | 133,586 | 3,328 | 61 |
| 2 | On | 14.32 | 122,016 | 11,008 | 61 |

These repeated turns verify output reduction and equivalent completion on the tested task. Provider cache counts differed and the task was a single ripgrep workload. Broader efficiency claims still require representative tasks and tighter cache controls.

A paired Ubuntu default OpenCode task used installed TypeScript 7.0.2 and an intentional TS2322 fixture. Direct TypeScript exited 1. The first preflight incorrectly expected exit 2 and was corrected to check the observed nonzero compiler result. Both model-issued turns preserved tool exit 1 and the compiler output byte for byte, and each model returned TS2322. RTK classified the enabled result as raw. The disabled result emitted no RTK receipt. This adds a representative failing task beyond the ripgrep-only pairs.

The existing control-plane CI workflow now runs a dedicated pinned RTK regression job on a hosted Ubuntu runner. It verifies the managed release archive and installed executable, runs the command-output contract, and runs the OpenCode callback test with the actual pinned binary. The initial GitHub run `46374984395` passed both the RTK job and the existing control-plane tests. This makes release pin or core adapter regressions observable in normal repository CI. Live provider canaries remain separate.

The burst-target inventory review found repository references to a Paperclip Daytona provider and a multi-driver sandbox bridge supporting Daytona and E2B. The checked fleet manifests and Ubuntu fleet configuration expose no approved live image or profile identifiers. Neither provider CLI appeared on the Ubuntu host PATH. These are configuration leads only. Live registration and runtime evidence require access to the applicable provider or bridge inventory. No sandbox was provisioned for this check.

Added an optional doctor gate for explicitly selected managed declarations. Strict checks passed against the live Mac Claude and Ubuntu OpenCode profiles with pinned RTK OSS 1.2.1. The gate returns nonzero for an unconfigured or disabled selected profile while preserving advisory default behavior. This checks declarations, not actual tool execution. The connected Paperclip fleet status tool still points to an unavailable local Docker daemon and returned no worker or burst inventory.

The RTK contract now exercises 30 logical lanes with eight overlapping executions against the real recovery-store allocator and pinned output adapter. All 30 produced distinct run directories, recovered their own exact bytes, and could not recover the neighboring lane’s artifact through their own store. The 26-check local suite including real ripgrep passed. This is a concurrency and storage fixture, not evidence of 30 registered provider workers.

A paired live Ubuntu default OpenCode test used a disposable marker append followed by ripgrep within one Bash command. Both RTK-on and RTK-off turns made one Bash tool call, appended one marker, returned the correct final line number, and preserved the direct ripgrep bytes exactly. The enabled adapter marked the redirect-bearing invocation exact. The disabled arm emitted no receipt. This verifies the mutation and output boundary on the tested model-issued compound invocation.

Two additional effective production agent profiles passed concurrent read-only canaries. `support` (`rtk-profile-support-c4225427`) and `finops` (`rtk-profile-finops-7d59106e`) each used the pinned 1.0.2 backend and the existing Claude DeepSeek fallback route. Each returned its final random value, emitted one filtered observation from 11,656 to 633 bytes, and recovered its own raw bytes exactly. The observed presentation times were 38 and 41 ms. The gateway’s previously verified `a11y` profile brings this route’s individually checked production agents to three.

The remaining DeepSeek-primary gateway profiles passed bounded production canaries: `hr` (`afa6ebc8`), `router` (`a062dcef`), `seo-auditor` (`0dc8a709`), `summarizer` (`923ca873`), and `swarm-dispatcher` (`7c8bdd6a`). Each turn matched the pinned backend, used the existing Claude DeepSeek route, returned the correct final fixture value, recorded one filtered observation, and recovered raw bytes exactly. All eight DeepSeek-primary registrations now have individual evidence for their observed Claude fallback; no claim follows for the separate 30 OpenCode lanes.

The registered production `refactorer` profile requested and executed its existing Ollama route through OpenCode on `litellm/hybrid-coder`. Canary `rtk-ollama-5259f081` matched the pinned backend and produced a valid private OpenCode receipt with one provider step. The model made no Bash call and did not return the fixture value. This establishes production OpenCode receipt transport on an existing route, while model-issued interception on that route remains unverified.

The Ubuntu Antigravity readiness recheck used the fleet backend’s default `gemini-4-carbon-high` model and a sandboxed tool-free prompt. It exited 1 with an invalid-model diagnostic before any tool call. The installed model listing contains Gemini 4 Hydrogen and Gemini 3.8 Flash variants, but no Carbon entry. This differs from the earlier HTTP 429 result and identifies a current configured-route availability blocker. The provider route and account were preserved.

A second isolated Antigravity readiness probe omitted the explicit Carbon model and used the account’s native default without tools. This resolved past model validation, then exited 3 with a quota response before a completed reply. Repository policy authorizes the existing subscription but contains no approved Hydrogen replacement pin. The registered Carbon route and the subscription were left unchanged. The two probes distinguish the invalid configured model from quota on the native default.

The existing metrics command now accepts repeated `--fleet-record` inputs and reports observed eligible and filtered counts, exact and raw classifications, missing receipts, runs without classified output, and known uncovered families by raw-byte volume. It rejects duplicate run IDs to prevent double-counting. Fixture verification covered mixed classified and unclassified records, ranking, and duplicate rejection. The export describes only the supplied run records, not an inferred fleet-wide denominator.

The new cross-run metrics command ran against the 30 newest unique terminal canonical fleet records on Ubuntu. All 30 lacked classified RTK output. There were no observed eligible commands or missing-receipt counters in that input, so an adoption percentage cannot be computed. The successful readiness and gateway CI canaries remain separate from this scheduled-run denominator. The caller-pin gap is now supported by sampled canonical records.

The reusable scheduled workflow now has an explicit readiness-only input. A dispatch through its exact published pin `91a0402b` succeeded as private projectsites.dev run `46376999555`. It validated repository identity, fetched the immutable implementation, and ran the RTK readiness step on a registered Ubuntu runner. Agent execution, finalization, cost rollup and upload were skipped by this mode. The branch was removed after completion. Existing scheduled callers retain their normal behavior and current pins.

Promoted the first scheduled caller, private projectsites.dev, to the verified reusable workflow and matching shared implementation pin `91a0402b`. The default-branch commit is `1d1176cd00b86d7904f64557ab88af8a68159430`. The only caller edits were the two immutable revision values; the cron, workflow inputs, selected runtime, and runner labels remained byte-identical. GitHub readback matched the intended workflow. At verification time GitHub had not created a scheduled run at the new commit. The other callers retain the old pin pending pilot evidence.

The backend now attaches allowlisted OpenCode RTK observations to its existing Langfuse OTLP span and private compute record. A loopback transport fixture invoked the real backend, confirmed only the selected numeric counters appeared as `rtk.*` span attributes, and verified that the reply was preserved. It used no live Langfuse credentials. Production ingestion and Claude observations on that transport remain open. No projectsites.dev scheduled pilot run had appeared at this check.

A live Ubuntu direct-backend OpenCode canary from `6b9c675c` used the existing LiteLLM route and fleet Langfuse credentials. Its local trace showed one eligible Bash result, 11,642 raw bytes, 563 presented bytes, and 96 ms. The backend attempted its existing OTLP export. A readback by trace ID using the Langfuse v2 observations endpoint returned HTTP 403. The exporter currently does not record the ingest HTTP response, so remote receipt remains unverified. The owner Mac connector separately reported that its Langfuse credentials were not configured.

For runs with OpenCode RTK observations, the backend now retains a private Langfuse transport receipt with the trace ID, whether it attempted export, and the HTTP status if received. A loopback rejection fixture verified a mode-0600 HTTP 403 receipt and an otherwise successful agent outcome. This separates submission status from remote readback, which still needs a live probe of the new backend revision.

The live Ubuntu backend retest at `73793507` completed on the approved OpenCode route. It recorded 11,642 raw bytes, 563 presented bytes, and 137 ms for one Bash result. The private transport receipt shows export attempted with no HTTP response captured within the fail-open path. An independent HTTPS request to the existing Langfuse health endpoint returned HTTP 503 with TLS verification successful. Remote ingestion remains unverified; a successful agent result does not imply telemetry delivery.

At `e8646a3e`, explicit-revision generator verification matched all 32 repository instruction targets, and all 11 canonical-policy, projection, and documentation tests passed. The full repository validator passed with two pack overlap warnings. These checks verify repository wiring and drift, while installed-profile evidence remains tracked separately. The latest projectsites.dev scheduled run was still on the pre-promotion commit at this check.

Fleet aggregation now distinguishes runs with no adapter receipt from those with explicit zero observed Bash events. Missing-receipt counters are included even when classification data is absent. A mixed four-run fixture passed. GitHub reports the projectsites.dev workflow active, but the latest scheduled run still predates the pilot pin. No current scheduled pilot execution was available to count.

Mac OpenCode’s default configuration still returned an opaque server error with an explicit home-directory workspace. A temporary profile used only the existing LiteLLM provider configuration from the Mac’s JSONC file, with tools denied and the existing credential broker. The approved Flash request then surfaced a structured APIError with HTTP 401 and an API-key diagnostic. This identifies an authentication failure on the tested isolated route. No credential, provider endpoint, or persistent profile was changed.

A direct Ubuntu default OpenCode check of the unchanged `litellm/hybrid-coder` model repeated the production route’s task failure outside the gateway. OpenCode catalog metadata advertises tool calling, but the live turn emitted one text step and no tool event, and did not return the fixture value. The native default RTK declaration remained active. This narrows the observed gap to a live model/tool invocation, independent of gateway receipt transport. The projectsites.dev scheduled run was still at its prior commit.

The backend and fleet finalizer now share the same validated Claude observation reader. A live Ubuntu Claude DeepSeek turn from `c3302c84` returned the final fixture value, and the backend emitted one observed Bash payload, one eligible command, 11,656 raw bytes, 633 presented bytes, and 68 ms through its OTLP request. A loopback sink verified the numeric attributes and confirmed the random fixture value was absent from the request. Three receipt and finalization tests also passed. Production bundle promotion and remote Langfuse ingestion remain outstanding.

Ubuntu now holds the thirteen-file telemetry bundle at `9f6f091e86c055617b2d8bb9a5aee5a40206be19`. Every file matched the published digest, Node syntax passed, and isolated OpenClaw inspection loaded the package as version 1.0.3. Production was left on 1.0.2 because the change’s remote acceptance endpoint still returned HTTP 503. The pilot scheduled workflow likewise had no new scheduled run at this check.

The OTLP exporter now labels its prompt-size estimate as an estimate and omits the previously fixed output-token value. It attaches observed OpenCode provider token and cache counters from RTK receipts separately, including across observed attempts, without interpreting them as cost or quota. A loopback exporter fixture verified the separate fields and omission of unrelated receipt data. This change is published but has not yet been staged in the 1.0.3 bundle.

The fleet prompt and its context receipt now carry bounded RTK observation counters from same-project prior run records. The handoff allows six numeric counter fields and up to eight adapter observations per prior run. The regression fixture checks explicit zero Bash events, Claude payload counts, legacy records, malformed records, foreign projects, and exclusion of transcript fields. The broader fleet suite also exposed a Python 3.9 incompatibility in the shared Claude observation reader, which now sums the validated counts using the Python 3.9 API. This verifies the local handoff path. The latest observed projectsites.dev scheduled run remains on the pre-pilot revision.

Fleet denominator reporting now exposes the count of runs with unknown Bash coverage. It recognizes the Claude completed-payload counter, separates usage-only receipts from adapter receipts, and preserves an explicit zero only when all receipts supply a zero. A seven-record fixture verified legacy, usage-only, explicit zero, mixed unknown, Claude, classified output, missing receipts, and rejection of an oversized counter. The latest projectsites.dev scheduled run remained on its pre-pilot revision.

Owner Mac Claude Code 2.1.197 passed a model-issued deny pair with the updated completed-output adapter and the pinned RTK OSS 1.2.1 binary. Each isolated subscription turn attempted the identical literal Bash command to create a disposable sentinel. Claude reported one matching permission denial with the RTK kill switch enabled and one with filtering enabled. Neither run created the sentinel or any recovery artifact. The preceding 1.2.1 and 1.3.0 scoped allow canaries are recorded in the [candidate qualification](../qualify-rtk-oss-1-3-0/proposal.md). Interactive ask parity for this profile remains open.

Owner Mac Claude Code 2.1.197 displayed its interactive Bash permission prompt in two disposable workspaces with the updated post-execution adapter enabled. A command-specific ask rule covered the literal sentinel creation command. At each prompt, the sentinel and recovery store were absent. Escape left the sentinel absent. Enter on the one-time approval created it. The canaries used process-scoped hook settings and the pinned RTK OSS 1.2.1 binary. This verifies both ask outcomes with interception enabled. The interactive kill-switch baseline remains open.

The owner Mac Claude Code interactive ask baseline also passed with `RTK_DISABLED=1`. The same native command-specific ask rule presented a prompt before execution in both disposable workspaces. Escape left the sentinel absent. One-time approval created it. Neither baseline run created a recovery store. Together with the enabled canaries, this verifies interactive approval and rejection parity for the scoped command. Separately, the three-file recovery ownership bundle from `9ee825b9` was staged under its immutable revision in the owner Mac's managed Claude profile directory and verified byte for byte against Git. The existing default activation still points to `62f322f1`.

The owner Mac default Claude hook now selects immutable bundle `9ee825b9caaa686aadcf8626ff74c5822951c88c` with the pinned 1.2.1 binary. All three installed files matched Git. Activation replaced only the managed hook path and retained the exact prior settings in the private `claude-profile-rollback-wks120fh` backup. A fresh default-profile subscription turn returned the final random match from a 250-line ripgrep fixture and recovered the complete Bash payload from one private artifact. Neither the designated native recall database nor tee output was created. Settings readback matched the intended one-path edit.

The owner Mac default Claude profile also passed a fresh kill-switch canary on the active `9ee825b9` bundle. With `RTK_DISABLED=1` and the normal default hook, the Claude stream recorded exactly one Bash call and its full 9,670-byte payload. The model returned the expected final token. The session created no private recovery store, native recall database, or tee directory, and the managed settings remained byte-identical. The latest projectsites.dev scheduled run remained on its pre-pilot revision.

Ubuntu's default OpenCode profile now loads `9ee825b9caaa686aadcf8626ff74c5822951c88c` with the pinned RTK OSS 1.2.1 binary. All six staged files matched Git. The first approved DeepSeek Flash canary returned the fixture answer but did not verify recovery, so the activation guard restored the exact earlier file. The retry placed the literal Bash command on its own prompt line. OpenCode issued the exact command once, reported 9,671 raw and 504 presented bytes, and returned the final random token. The private artifact matched the complete Bash output, and the designated native recall database and tee directory were absent. The new activation survived readback. The original activation remains in the private `rollback-9jbnappl` backup.

Ubuntu's active OpenCode bundle `9ee825b9` passed the default-profile kill-switch control on the same approved DeepSeek Flash route and 250-line fixture shape. With `RTK_DISABLED=1`, exactly one literal Bash invocation returned all 9,671 bytes byte for byte and the model reported the final token. There was no RTK tool receipt, new private recovery store, native recall database, or tee directory. The activation file remained byte-identical.

Legion and OMEN now load the same default OpenCode recovery bundle as Ubuntu, `9ee825b9caaa686aadcf8626ff74c5822951c88c`. On each host all six files matched Git, and the activation readback confirmed the intended revision. Each approved DeepSeek Flash canary issued exactly one literal Bash invocation, returned the final random token, reduced 9,671 bytes to 504 presented bytes, and recovered all original bytes from one private artifact. Neither host created the designated native recall database or tee directory. Both prior activations were retained byte for byte in private backups, `rollback-yq_nznny` on Legion and `rollback-eensql5w` on OMEN.

The Legion and OMEN default OpenCode profiles passed live kill-switch controls on bundle `9ee825b9`. Each approved DeepSeek Flash turn issued one literal Bash command, preserved all 9,671 output bytes, and returned the correct final token. Both controls left the activation byte-identical and created no RTK tool receipt, private recovery store, native recall database, or tee directory.

Hosted control-plane run `46385588333` passed the ripgrep family change at `e42fbfcb`, including callback, receipt validation, and metrics aggregation tests. The Ubuntu default OpenCode profile now loads that immutable revision. A live DeepSeek Flash canary produced one filtered `rg` receipt with 9,671 raw bytes, 504 presented bytes, and 139 ms presentation time. It returned the correct final token and recovered all bytes from the private store. The previous activation is backed up as `rollback-vbd1__bo`. Legion and OMEN still use the prior receipt revision.

Legion and OMEN now load the same `e42fbfcb` default OpenCode receipt bundle as Ubuntu. Both matched the six committed files and passed live approved DeepSeek Flash canaries. Each emitted a filtered `rg` receipt, presented 504 of 9,671 bytes, returned the correct final token, and recovered exact original bytes. Presentation took 53 ms on Legion and 45 ms on OMEN. The previous activation files were retained in private backups `rollback-pweemub5` and `rollback-qfp42zwt`, respectively. These host canaries do not establish the scheduled path.

A host-side denominator audit used the published metrics code against the Ubuntu fleet log directory. It examined all 827 regular run records, excluded one nonterminal record, and found no duplicate run IDs. The 826 terminal records span October 8 to November 30, 2026, with 290 successes and 536 failures. All 826 lacked adapter observations and therefore have unknown Bash coverage. There were no observed zero-Bash runs and no confirmed eligible commands in this corpus. The archive by itself cannot establish adoption. The separately verified gateway and runner canaries do not supply the missing denominator for these historical runs.

The two latest projectsites.dev scheduled runs on the old caller revision, `46330030569` and `46295734875`, both have matching canonical records on the Ubuntu runner host. In both, OpenClaw returned exit 0, the result commit matched the base, and the fleet wrapper rejected the run for missing structured agent completion evidence. Both records lack RTK receipts. The latest job separately failed GitHub artifact upload against the storage quota, with zero artifacts listed by the API. The scheduled workflow still has zero runs at the pilot commit `1d1176cd`. Keep completion-evidence and artifact-delivery failures distinct when checking the pilot.

The first scheduled projectsites.dev pilot, `46386409809` at `1d1176cd`, completed on `ubuntu-proxmox-primary-01`. Its RTK readiness and summary steps succeeded. The runtime returned exit 0, but the fleet job failed because the structured agent report was absent and the result commit stayed at the base. The runner's canonical record contains one Claude adapter receipt with 31 completed Bash payloads, 17 exact and 14 unqualified. All 184,455 observed bytes stayed raw and zero eligible commands were confirmed. The outer OpenClaw trace labels the request Codex and reports zero calls in its own tool summary. The runner-local backend compute trace attributes actual execution to `claude-deepseek` and records exit 0 and 423.976 seconds. The backend injects the Claude recovery hook only for that route. This attributes the observed payloads to the scheduled Claude DeepSeek execution. GitHub artifact upload again failed on storage quota, and the API listed zero artifacts. [Scheduled run](https://github.com/heymegabyte/projectsites.dev/actions/runs/46386409809)

The real ESLint 10.15.0 contract passed for exit 0 with a warning, exit 1 when the warning budget was exceeded, and exit 0 with JSON diagnostic output. The adapter preserved stdout byte for byte in each case and retained no copy. The warning-budget fixture separately checked the stderr diagnostic and the structured fixture parsed the warning rule and severity. The full local command contract passed all 28 checks with real ripgrep enabled.

A comparison with the canonical backend compute traces from the two runs before promotion shows both requested Codex but executed through `deepseek-http-fallback`. The pilot requested Codex and executed through `claude-deepseek`. The outer OpenClaw winner model alone would misattribute all three runs. The pilot trace also records 176,999 input, 3,104,896 cache-read input, and 14,459 output tokens from the backend. These are single-run provider counters. They establish neither comparative efficiency nor a billed cost.

The pilot worktree held no misplaced agent report, and its canonical record contained zero major actions, tests, or changed files. The wrapper and backend agree on the intended report path. The scheduled prompt had required work only in the worktree and then instructed the model to write its report outside that worktree. The wrapper now explicitly authorizes that report path and requests observed partial evidence before a final reply. A fleet integration test checks the actual generated prompt. This removes the conflicting instruction. A scheduled run on a caller pin containing this change is needed to determine whether it affects report delivery.

Hosted CI run `46388368283` passed at the completion-prompt change `7fd1307f`. A separate live canary used the projectsites OpenClaw agent and its observed Claude DeepSeek backend with the same fleet context and explicit report-path exception. In disposable host directories it ran one ripgrep fixture and wrote a correctly shaped report with the observed token outside the worktree. The backend exited 0, returned the expected token, and recorded one filtered and one exact Bash payload. The filtered payload recovered byte for byte. This verifies the backend can complete the scoped report write while RTK is active. It does not establish completion of a full scheduled iteration.

Claude completed-output receipts now record a fixed command-family label. The fleet reader ranks unqualified families by input bytes using those labels. Legacy rows retain their original classification and byte counts, with no invented family. A real hook-process fixture verified that two families rank by observed bytes and that the private command argument is absent from both the observation row and the exported receipt. Installed gateway promotion remains outstanding.

Hosted run `46388998952` passed at `ea5906ef`. A live owner-Mac subscription canary loaded the changed Claude hook through temporary settings and made one model-issued `rg --count` call. The model returned 25. The receipt classified the two-byte Bash payload as unqualified, ranked `rg` with one command and two raw bytes, and confirmed zero eligible commands. The randomized search argument was absent from both the on-disk observation and exported receipt. The installed gateway still uses its previously verified bundle.

Ubuntu now has the thirteen-file OpenClaw candidate from `ea5906ef8a781bbcc913f53444b3012bc7add77b`. Every file matched Git and the Node backend passed its syntax check. A live direct invocation of the staged backend used Claude DeepSeek with RTK enabled, returned the correct match count, and collected an unqualified `rg` family with one command and two raw bytes. The randomized argument was absent from the private observation and exported receipt. The installed gateway was left active on its previous version. The Langfuse health endpoint still returned HTTP 503, leaving remote delivery acceptance open for the candidate telemetry bundle.

Fleet finalization now retains the policy SHA-256 and exact RTK version from matching OpenCode metrics receipts. The private receipt already recorded both fields, but the canonical run record used to discard them. The finalizer validates their fixed formats and keeps legacy receipts without those fields readable. A fixture verified both preservation and rejection of malformed or unrecognized metadata. Claude receipts and remote ingestion still need equivalent provenance coverage.

Claude backend attempts now capture the selected RTK executable's version and the bundled policy digest before launching the hook. The hook records only validated stamp values, and the fleet reader retains each value only when all valid observations agree. Mixed-version and legacy receipts keep their counters without a guessed version. The hook-process and collector fixture verified matching and conflicting stamps. Node syntax and the focused fleet receipt tests passed. Scheduled deployment and remote provenance still require canaries.

Hosted control-plane run `46392105983` passed at `5b29a66d`. Ubuntu holds all thirteen files of that immutable candidate, verified against Git. A live direct Claude DeepSeek canary using the staged backend completed one eligible Bash command and returned the correct final token. Its collected receipt reported RTK OSS `1.2.1` and policy SHA-256 `22d664a464038c5ca71c1ae8005b7fc49e910a2df5919522b3bc23c33b708b21`, matching the staged policy bytes. This verifies provenance from the backend launch through the Claude receipt reader. Scheduled ingestion and production gateway activation remain open.

A guarded production activation attempted to move the Ubuntu gateway from `21b46ea2` to the staged `5b29a66d` bundle. The authenticated status gate reported all active-work counters at zero and empty write custody. The updated gateway returned healthy with the same 35 agent IDs. Its direct agent RPC canary then exited 1 before writing a backend compute trace or RTK observation, so no runtime attribution was possible. The guard restored both prior files byte for byte from `gateway-rollback-bq2s8l42`, restarted the service, and verified healthy readback with all 35 original agent IDs. The previous bundle remains active. Next promotion requires a known-good direct RPC request verified against the active baseline and capture of its sanitized failure classification before another restart.
