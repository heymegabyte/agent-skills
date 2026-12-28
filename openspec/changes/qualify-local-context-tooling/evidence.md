# Local release qualification

Darwin arm64 canary used disposable homes and synthetic files. It opened each released server over stdio, initialized MCP and enumerated the actual tools. No host MCP registration was added.

| Tool | Verified download | Observed result |
| --- | --- | --- |
| Codebase Memory v0.12.1 (MIT) | `codebase-memory-mcp-darwin-arm64.tar.gz`, SHA-256 `9bfcbe38414b47969a3e1d1c1999f5357409387c86fa3d24221b5458267660d2` | Handshake reported 0.12.1. Fast indexing returned one project bound to the fixture root. Bounded graph search returned the expected functions from TypeScript, JavaScript, and Bash with no truncation. Coverage returned matching generation and best-effort metadata for all three paths. |
| Context Mode v2.2.4 (Elastic License 2.0) | `context-mode.tar.gz`, SHA-256 `4f77b4f6b398db605ef9dbca3257a225ea336c079f2e04e7f671fbe363696609` | Package and CLI reported 2.2.4. The stdio handshake reported `dev`, so use the verified artifact digest and CLI version for release identity. `ctx_index` indexed a 1,000-line fixture and `ctx_search` recovered the planted Unicode diagnostic in session scope. |

Digests matched the GitHub release API metadata. Context Mode's package requires Node >=24.15.0. The canary ran with Node 26.13.1. The upstream Codex plugin manifest declares default tool approval. Host activation requires verifying that native integration preserves existing approval decisions, including for local subprocess execution.

The observed CBM schema supports explicit project selection, coverage pagination, and bounded graph search. Context Mode exposes `ctx_execute`, `ctx_batch`, `ctx_index`, `ctx_search`, `ctx_resume`, `ctx_stats`, and `ctx_doctor`. Coverage here is limited to a synthetic three-file graph and same-session retrieval. Wrong-worktree rejection, real compaction, native hook interaction, rollback and combined execution are open.

## Linked worktree and stale file probe

Two linked worktrees shared the same Git commit. The detached worktree replaced the TypeScript function with `linkedMarker`. With automatic project names, the server listed distinct identities and roots. With explicitly named projects, bounded searches returned only `contextMarker` for the main fixture and only `linkedMarker` for the linked fixture.

After replacing the main fixture's function with `staleMarker`, `check_index_coverage` reported `metadata_changed` and recommended `read_source_and_reindex`. A subsequent graph search still returned `contextMarker`. Treat the coverage freshness field independently of the simultaneously returned `no_recorded_issue` status. A matching commit alone also misses dirty edits in a linked worktree.

In the original fixture, `trace_path` returned one inbound caller from the JavaScript file for the TypeScript function, with LSP as its reported resolution strategy. These results establish upstream behavior. They do not exercise a fleet-side guard or provider-backed session.

## RTK to Context Mode recovery probe

On Darwin arm64, the RTK 1.2.1 completed-output adapter presented 667 bytes from a 21,382-byte `rg -nH -- NEEDLE fixture.txt` result. The command ran once with 450 Unicode matches. The recovery CLI restored byte-identical output, verified with `cmp`. The preview omitted diagnostic row 231.

Context Mode v2.2.4 refused `ctx_index(path)` for the recovered file outside the project root. The canary supplied the authorized recovered UTF-8 text via `ctx_index(content)` with a source label. A fresh Context Mode MCP process retrieved row 231 with that source label and worktree scope. In a separate restart probe, session scope returned zero sources, worktree scope found the previous source, and empty `ctx_resume` described the new session. This demonstrates recovery within a retained local store across process restarts. Harness compaction and profile activation remain unverified.

## Native Codex MCP profile canary

Codex CLI 0.172.0 loaded the pinned binaries in a disposable config home through native stdio MCP registrations. The app-server protocol listed exactly the configured tool subset for each server. In a read-only ephemeral thread, direct tool calls returned a Codebase Memory project-list response and successfully indexed and retrieved the synthetic Unicode marker with Context Mode. The thread used no model turn. An incidental Responses WebSocket connection attempt failed.

The Context Mode allowlist exposed `ctx_index`, `ctx_search`, `ctx_resume`, and `ctx_stats`. A direct call to the disabled `ctx_execute` returned a Codex tool-disabled error. The canary used neither upstream hook installation nor default tool approval. This verifies the constrained local MCP profile without qualifying native hooks, provider-backed sessions, or subprocess execution.

## Versioned local staging

Run `python3 -B bootstrap/stage-context-tools.py --archives <download-directory> --prefix <private-install-root>` with the pinned release archives listed above. The stager prints the two versioned directories for an explicit harness binding. It checks SHA-256 before extraction and checks the staged paths, bytes and file modes on repeat runs. The Darwin arm64 release pair staged twice and passed the isolated Codex canary from those staged paths. The Darwin x86-64 and Linux portable pins are available for host qualification. No harness configuration is changed by staging.

## Default Codex local activation

The macOS arm64 host staged both releases in the private versioned tool store and appended two native stdio registrations to the default Codex 0.172.0 profile. The update preserved every existing TOML value and retained a private pre-change backup with the exact post-change digest. No hook or approval configuration was added.

A new app-server process enumerated the expected tools through named MCP status requests against the actual profile. Codebase Memory exposed project, status, coverage, search and trace. Context Mode exposed index, search, resume and stats. This qualifies tool discovery on the installed default profile. Provider-backed model use, native hooks and fleet activation still require separate evidence.

A second app-server probe used the default installed configuration in an ephemeral read-only thread with a disposable working directory. Codebase Memory returned its project inventory. Context Mode indexed and retrieved a synthetic Unicode diagnostic by source and session scope. These were direct MCP calls without a model turn.

A rollback rehearsal first matched the live configuration against the recorded activation digest. In a disposable Codex home, restoring the exact backed-up bytes removed precisely the two managed registrations. Restoring the activation bytes returned both registrations. The live configuration was checked afterward and remained byte-identical.

## OpenCode stdio qualification

OpenCode 1.19.4 on Darwin arm64 reported the pinned Codebase Memory server connected in a disposable profile via `opencode mcp list --pure`. The empty-profile baseline exited successfully. The same command with Context Mode as the sole registered server exceeded an eight-second observation bound with a three-second configured MCP timeout. The combined registration also exceeded 15 and 30 seconds.

The Context Mode v2.2.4 binary with `--agent opencode` initialized and listed its tools promptly when launched directly over stdio. The result isolates the observed failure to the OpenCode registration path in this probe. The release provides a separate in-process OpenCode plugin, which still requires qualification with the existing RTK adapter. Live OpenCode profiles kept their existing configuration.

### OpenCode plugin host probe

The pinned Context Mode plugin indexed and recovered Unicode evidence when invoked through the constrained adapter in Node. The adapter test verified that Bash results remain available to RTK without a second presentation transform and that the Context Mode pre-tool hook can still deny an operation.

The same host's OpenCode 1.19.4 served its built-in tool inventory from a disposable profile with no plugins. With the Context Mode and RTK adapters configured, the tool inventory request timed out over an authenticated loopback server. Both an explicit file plugin list and auto-discovery via local plugin symlinks timed out. An RTK-only auto-discovery control also timed out, so the probe does not isolate the issue to Context Mode. In-host composition remains unverified.

A local auto-discovery control containing only a minimal test plugin also timed out while listing tools. The plugin's factory marker was absent at the eight-second observation bound. That narrows the failure to the local plugin loading path before either integration adapter executes. The probe does not identify the underlying loader or dependency failure.

Claude Code 2.1.197 accepted both native local MCP registrations in a disposable configuration home. Its combined `claude mcp list` probe exceeded a 15-second observation bound, so this verifies registration only. Separate connection probes are needed before any Claude profile activation.

### Native stdio connection recovery

A Claude stdio trace under a disposable home saw the initial `initialize` request with no reply when the configured Node executable was a Volta shim. Resolving Node with `node -p process.execPath` before isolating the home gave a direct executable path. With that path, both pinned servers reported connected together in Claude Code 2.1.197 and in OpenCode 1.19.4. This supersedes the earlier stdio connection timeout observations. Connection probes did not invoke model-facing tools. OpenCode's separate in-process plugin loader timeout remains open.

### Provider-backed Codex approval boundary

A synthetic `codex exec` turn used the installed default provider route and a temporary Git directory. It completed with 93,540 input tokens, including 64,256 cached tokens, and 250 output tokens. These are provider-reported counts from the turn receipt.

The model called Codebase Memory `list_projects` successfully. Codex refused its Context Mode `ctx_index` request because approval was required and this noninteractive invocation used `-a never`. The subsequent `ctx_search` reached Context Mode and reported that the source was absent. This verifies model-facing connection and approval enforcement. A provider-backed write and recovery canary still needs an approval-capable session.

A follow-up provider-backed canary seeded synthetic evidence through a direct local MCP call in a temporary Git worktree, then closed that process. A new ephemeral Codex turn with read-only sandbox and approval policy `never` successfully called `ctx_search` in worktree scope. The tool receipt returned the exact planted Unicode text and exit marker. This verifies model-facing recovery across processes with existing approvals. It does not qualify model-facing indexing or harness compaction.

### Codex native compaction and tool retrieval

The installed Codex profile ran a provider-backed ephemeral thread in a disposable directory. A direct Context Mode MCP call seeded a synthetic Unicode diagnostic. After an initial model turn, the probe called `thread/compact/start` and observed the `contextCompaction` item and its completed turn. The subsequent model turn called `ctx_search` in worktree scope and its completed tool response contained the exact diagnostic and exit marker.

The first probe observed the compaction item but submitted the next turn before the compaction turn had completed. Codex rejected it as `ActiveTurnNotSteerable`. Waiting for the completed turn resolved the sequencing issue. This verifies retrieval after native compaction with the local evidence store. Context Mode’s native compaction hook and cross-host handoffs were outside this canary.

### Linux runner and cross-host evidence probes

Legion and OMEN reported Linux x86-64 and resolved Node 26.13.0 via mise. The versioned stager verified both archives on each host. The pinned CBM and Context Mode processes completed MCP initialization and tool enumeration under disposable homes. CBM warned about a group-writable ancestor, which must be reviewed before persistent activation. Zen’s SSH banner exchange timed out during this inventory pass.

A separate handoff copied the synthetic RTK-recovered artifact from macOS to Legion. Legion verified the SHA-256 of the evidence and the pinned Context Mode archive, indexed the recovered content in a fresh local store, and retrieved the planted Unicode diagnostic at row 231. The transfer used only the evidence bytes. This qualifies portable artifact recovery on those two hosts, with production checkpoint rebinding and fleet profile activation still pending.

### Guarded CLI transport

The graph guard now has an argv-based Codebase Memory CLI binding for a trusted absolute executable and selected worktree. It uses a 15-second subprocess timeout and a 1 MiB output bound. The live v0.12.1 test used this binding for status, coverage and query calls. It returned the expected fresh symbol and refused both a changed worktree fingerprint and refreshed caller metadata backed by stale index coverage. Native MCP registrations still require an explicit route through the guard.

The checkpoint-bound graph command and its negative cases passed on Legion against the pinned Linux x86-64 portable release. The first test emitted group-writable ancestor warnings. Giving the disposable MCP home mode 0700 cleared them on rerun. The persistent Legion managed tool prefix was also tightened to 0700. The stager now creates its prefix with mode 0700 and rejects a group- or world-writable install prefix. A local staging probe verified both the rejection and the new default mode.

### Guarded graph through native Codex

Codex 0.172.0 loaded the task-bound stdio adapter in a disposable profile with a single graph registration. The app server discovered only `query_checkpoint_graph`. In a read-only ephemeral thread, a direct MCP call returned the expected symbol from the pinned v0.12.1 index. Editing the source in that checkout caused the same call to return a tool error without structured graph data. This qualifies the native task profile and stale rejection without using a model turn. Fleet launchers still need to supply the task binding.

A provider-backed Codex turn loaded the scoped registration through invocation overrides. Its first model-facing call required approval because the tool lacked a read-only annotation. The adapter now declares its existing read-only query semantics. With the sandbox and approval policy unchanged, a fresh provider turn successfully called `query_checkpoint_graph` and the tool receipt returned the expected fixture symbol. The task-scoped profile had no raw Codebase Memory registration enabled for that invocation.

### Provider-backed Claude context canary

Claude Code 2.1.197 ran a Sonnet turn in a synthetic workspace using a per-invocation strict MCP configuration for the two pinned local servers. The first attempt passed an empty native tool list and obtained no tool receipts. The repeat kept the discovery tool available, explicitly allowed the two evidence calls, and denied shell and file tools. Its stream recorded Codebase Memory `list_projects` followed by Context Mode `ctx_search`, and the search result contained the exact pre-indexed Unicode diagnostic and exit marker. This verifies model-facing execution through temporary native MCP registrations. The registered Claude profiles and Context Mode hook integration still need separate qualification.

### Native Claude plugin hook compatibility

Claude Code 2.1.197 loaded Context Mode 2.2.4 with `--plugin-dir` in a temporary Sonnet session. SessionStart ran, the local SQLite store recorded the prompt and a successful Bash command, and the tool receipt preserved the exact Unicode stdout. Claude also auto-discovered the release's generic `hooks/hooks.json` and rejected event names including `BeforeTool` and `PreCompress`. The debug log marked the plugin unavailable for MCP with `hook-load-failed`.

Repeating the probe with only the generic hook file removed from a disposable copy cleared the hook schema errors. The Claude-specific hook manifest still ran and stored the successful Bash event. Both runs used strict MCP isolation and exposed no MCP servers, so the retry qualifies hook loading only. The verified release directory stayed intact. Persistent activation needs a reproducible Claude-specific plugin projection and a joint test with existing RTK hooks.

With strict MCP isolation removed and external tool permissions restricted, the Claude-specific copy exposed one plugin server. Claude connected over stdio. A first probe constrained the tool set to ToolSearch and yielded no tool calls. The repeat allowed discovery and the targeted MCP tool while denying shell and file tools. The Sonnet turn called ToolSearch, then `mcp__plugin_context-mode_context-mode__ctx_stats`, and returned the successful tool result.

The existing checksum-pinned stager now supports `--claude-plugin`. It creates a separate versioned directory for Claude and omits only the generic hook manifest from that projection. Two staging passes and a directory comparison confirmed stable contents and exactly one omitted file. The canonical release still includes both hook manifests. Persistent installation and the joint RTK hook canary remain open.

### Claude RTK and Context Mode output ownership

A temporary Sonnet turn using the installed RTK hook and the Claude-specific plugin returned two competing `updatedToolOutput` responses for one Bash search. RTK saved its recovery artifact, but the final tool receipt presented Context Mode's replacement. Hook order cannot define the presentation route.

The stager's explicit `--claude-rtk-plugin` variant removes Bash from Context Mode's successful PostToolUse matcher. Context Mode's other hook declarations and MCP registration remain available. In the repeat Sonnet turn, RTK alone presented the Bash preview and recovery reference. The receipt recorded 10,811 original bytes and a 1,095-byte preview. The retained bytes matched an independent raw ripgrep capture except for the trailing newline Claude omits from its Bash result. The Context Mode store recorded the prompt with no duplicate successful Bash event. This profile variant gives RTK ownership of successful Bash output even when RTK leaves the output unchanged. Context Mode remains available for deliberate indexing and other native events. The default Claude profiles were left untouched.

### OpenCode Bash output ownership

For OpenCode 1.x profiles that enable RTK, register `control-plane/context-opencode.mjs` alongside the RTK output adapter and set `EMDASH_CONTEXT_OPENCODE_PLUGIN` to the absolute path of the verified Context Mode `opencode/plugin.js`. The wrapper is the Context Mode registration for this profile. It exposes the five evidence tools, preserves pre-tool and other event hooks, and leaves Bash post-tool presentation to RTK.

In an isolated Ubuntu OpenCode 1.19.5 loopback turn, both plugin orders gave RTK the full 10,812-byte Bash result. Both recovery artifacts matched the raw command output byte for byte. Context Mode recorded no duplicate Bash event. The focused adapter test also checked evidence-tool filtering, non-Bash delegation and pre-tool preservation. Persistent launcher wiring and approved LiteLLM execution remain open.

The OpenCode evidence adapter preserved native read authorization in a matched Ubuntu 1.19.5 loopback canary. Both runs allowed `ctx_index` and requested the same synthetic file. With native read denied, OpenCode emitted a tool permission error and the isolated evidence database contained zero sources. With native read allowed, the tool completed and stored one source. Both orchestration processes exited 0, so the structured tool receipt is necessary to distinguish denial from success. This qualifies the file-read boundary for the tested local profile. Production provider verification and URL-backed indexing remain open.

A separate Ubuntu loopback canary allowed `ctx_index` while denying native `webfetch`. The fixture provider requested indexing a URL on its own local server. OpenCode returned a structured permission error. The fixture server observed zero GET requests and the isolated database contained zero indexed sources. This verifies the denial path before outbound fetch in the tested profile.

The launcher integration at `feed4d899570eeacb2a65dd2af21746311c6efd9` also passed a staged Ubuntu OpenCode 1.19.5 loopback run with the launcher-generated plugin list. RTK recorded 10,812 raw bytes and presented 981 bytes, the recovery artifact matched the raw result byte for byte, and Context Mode recorded prompt and cost events. The provider name selected the existing LiteLLM launcher branch and the test traffic stayed on loopback.

The Ubuntu OpenCode 1.19.5 loopback profile recovered a middle Unicode diagnostic from the prior launcher-driven Bash canary. The retained 10,812-byte RTK artifact matched independent raw stdout and its preview omitted the planted line. An initial attempt to index the artifact outside the fixture worktree returned a project-scope rejection in the tool text, despite OpenCode marking the call completed. The subsequent search saw zero sources. The retry copied the verified synthetic artifact into the authorized fixture, denied external-directory access, indexed the in-worktree copy, and retrieved the exact `NEEDLE 073 synthetic café diagnostic` text. The SHA-256 was checked before indexing and the working copy was removed afterward. This verifies the RTK-to-Context Mode recovery path and the out-of-project rejection.

### Repeatable OpenCode profile activation

After staging the checksum-pinned release, run `python3 -B bootstrap/activate-context-opencode.py activate --profile <opencode-config-directory> --prefix <managed-context-tool-prefix> --plugin <staged-opencode/plugin.js>`. The command uses the repository's evidence adapter in a private, digest-addressed directory. Use the same paths and checkout with `rollback` to remove the managed registration.

A disposable profile passed two activations, two rollbacks and foreign-registration refusal for both operations. The existing RTK declaration stayed byte-identical. OMEN OpenCode 1.19.5 then passed two activations in its default profile, listed exactly the five allowed evidence tools and completed `ctx_stats` through a loopback provider without a plugin override. Its database recorded one prompt, command and cost event. The first database read attempted to use an absent SQLite CLI. Python's SQLite driver completed the read-only check. The OMEN registration remains active.
