## Why

The strict OpenCode launcher completed a provider-backed three-tool turn on OMEN with a local checkpoint binding. The isolated gateway exposes its admitted graph through a Unix socket, which the fleet launcher currently accepts only for Codex. OpenCode needs the same host-authorized transport before a gateway worker can use it.

## What Changes

- Accept a host-provided graph socket on the existing strict OpenCode route.
- Reuse the guarded MCP bridge and preserve trusted workspace, deadline, credential and report handling.
- Verify fail-closed rejection of mixed or invalid graph inputs before the model starts.

## Impact

High priority for scheduled OpenCode context execution. This change depends on the admitted graph socket and the strict OpenCode launcher. Gateway harness selection, sandbox profile packaging, approved provider egress and live scheduling are subsequent rollout dependencies.
