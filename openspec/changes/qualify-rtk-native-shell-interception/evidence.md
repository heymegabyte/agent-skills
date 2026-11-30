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
