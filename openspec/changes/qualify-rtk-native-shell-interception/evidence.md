# Initial qualification

Repository baseline `1394085d6f4a8e7008be2a40a87e2643a64ac645`. The local host reported Darwin arm64, Codex 0.172.0, Claude Code 2.1.197, and OpenCode 1.19.4. Gemini was absent from the shell PATH.

Selected [RTK release v1.2.1](https://github.com/rtk-ai/rtk/releases/tag/v1.2.1) at source commit `d0f0399a5ff8cd1d81325a033f0b2d8864d665f6`. Downloaded and SHA-256 verified `rtk-oss-aarch64-apple-darwin.tar.gz` against release metadata digest `5a37e5e8e016b559597024900e7b21cff7a0015aa189ac6ac80d461cbb4be65b`. The archive contained `rtk` and `LICENSE`. The binary reported Mach-O arm64 and `rtk 1.2.1`.

- The four documented initialization modes exist. In isolated dry runs, OpenCode also proposed Claude changes. Codex respected an isolated `CODEX_HOME` and rejected `--no-patch` in Codex mode.
- The pinned OpenCode plugin has separate 1.x and 2.x entry points. The 1.x hook receives no active agent field. Its source routes rewrites through `rtk hook opencode` and consumes JSON stdout. [Pinned plugin source](https://github.com/rtk-ai/rtk/blob/d0f0399a5ff8cd1d81325a033f0b2d8864d665f6/hooks/opencode/rtk.ts)
- `rtk rewrite -- 'git status --porcelain=v1 -z'` returned exit 0 with a rewrite candidate. `rtk hook opencode 'git status --porcelain=v1 -z'` also returned a candidate with a stderr warning that permission parsing failed. These were rewrite probes and did not dispatch a shell tool call.
- `rtk rewrite -- 'pnpm exec tsc --noEmit'` returned `rtk tsc --noEmit`, removing the package-manager prefix. Workspace resolution parity needs a separate fixture.
- An `RTK_DISABLED=1` command prefix returned an empty OpenCode hook response. Process-level disable and real harness behavior remain to be verified.

A disposable Git repository with an untracked Unicode filename produced identical status, stdout bytes, and empty stderr for raw Git, RTK's Git command, and RTK bypass with `git status --porcelain=v1 -z`. This confirms parity for that specific fixture. Exact-output commands still require raw routing.
