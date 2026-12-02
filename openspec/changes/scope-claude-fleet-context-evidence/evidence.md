At revision `1610ddb1848afdffc1e8b7e0bd1f4ade97cfd568`, the active Ubuntu strict Claude MCP file listed twelve existing servers and no Context Mode server. The pinned Context Mode 2.2.4 server exposed its full native inventory, including execution and maintenance tools. [Upstream architecture](https://github.com/mksglu/context-mode/blob/main/docs/how-it-works.md)

The disposable Ubuntu probe started two Context Mode stores for the same Git checkout. It seeded a synthetic diagnostic into one store. An initial search asked for session scope in a newly opened process and returned no match. With worktree scope, the selected store returned the exact token and the second store returned no match. The test selected each store with `CONTEXT_MODE_DATA_DIR`.

A live native Claude DeepSeek turn used strict MCP configuration and enumerated the remaining pinned server tools in its native deny list. The init receipt exposed only `ctx_search` and `ctx_stats` from the scoped server. Both returned successfully, and the final reply contained the exact planted token. The CLI exited 0. No shell tool was exposed by this fixture. This qualifies the tested pinned release and per-invocation configuration. Existing gateway settings remain in use.

## Guarded launcher integration

A trusted host can set `EMDASH_CLAUDE_CONTEXT_SERVER` to the absolute real path of the staged Context Mode 2.2.4 server. The JavaScript fleet adapter applies it only when launching Claude with a verified graph binding. It validates the fixed server SHA-256, rejects a duplicate Context Mode server in the strict host configuration and assigns a private `context-mode` directory beneath the run log root. The child receives the scoped MCP configuration and the pinned server's seven non-evidence tools in the native deny list. The raw host selector is removed from the launcher's child environment.

The process tests used the real pinned server file to verify strict registration, the exact deny list, mode 0700 storage and source-selector removal. They also verified prelaunch rejection for a wrong digest and duplicate registration. The existing guarded Claude graph-only test passed without the opt-in. The scheduled worker still needs to supply the trusted server pin and evidence scope in its execution environment, then pass a live scheduled provider canary.

## Published guarded launcher canary

The published launcher at `cb5163bd2ad452ce6f2c67b4597a2fcef96212d5` ran a native Ubuntu Claude DeepSeek turn with a fresh graph checkpoint for a disposable checkout and the pinned Context Mode server. A separate local MCP session seeded `orangeGlass931` into the run's private evidence store before dispatch. The prompt supplied the search prefix only. The launcher used the existing strict host configuration and its new invocation-scoped registration.

The compute receipt recorded `claude-deepseek` for requested and executed runtime, one completed graph call, zero failed graph calls, one accepted reply and exit 0 in 31.780 seconds. The reply contained both the unprompted full graph symbol `ironSpruceScopedClaudeMarker` and the exact private evidence token. The store had mode 0700. This exercises the published guarded launcher on the live provider. A scheduled gateway worker still needs to pass a trusted evidence pin and select that route.

## Admitted graph socket

The JavaScript launcher now accepts the existing host graph socket on the explicit Claude DeepSeek route. It configures the strict Claude MCP bridge with only the socket path and uses trusted host workspace, run identity and deadline settings. The guarded evidence pin can accompany that socket. The launcher rejects mixed graph authorities, relative or malformed sockets, and unsupported Claude subscription selectors. It removes the raw socket selector from the child environment.

The focused process suite passed the Claude DeepSeek socket registration and rejection cases, pinned Context Mode scope, and existing Codex and strict OpenCode socket routes. This verifies the launcher boundary. Gateway worker selection and an authenticated scheduled Claude invocation remain open.
