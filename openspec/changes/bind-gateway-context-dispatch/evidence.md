# Gateway context dispatch evidence

The installed Ubuntu OpenClaw 2026.9.8 SDK declares `registerCliBackend` with a static command configuration. It supports static environment injection and session-argument substitution. The fleet plugin presently selects `sessionMode: "none"`. The scheduled coordinator's subprocess sends a message file to an already running gateway. It does not propagate its process environment to the backend child. A per-turn graph request has been exercised through direct launcher canaries.

The strict adapter test supplied a graph declaration as prompt text. The prompt still reached the model input, but the launcher produced no graph overlay and omitted graph counters. All nine strict OpenCode adapter tests passed. A production transport must retain this boundary and test replay and cross-worktree mismatch before enabling a task-scoped graph on the gateway.
