## Why

OMEN verified the strict OpenCode launcher with the approved LiteLLM provider. The isolated gateway worker has a CONNECT relay restricted to the Codex subscription host. Strict OpenCode needs a separately pinned relay for its LiteLLM host while preserving the existing Codex route and private network namespace.

## What Changes

- Add an explicit LiteLLM relay selector limited to the approved hostname and port 443.
- Keep the existing default Codex allowlist and verify cross-provider and arbitrary-host requests are denied before upstream connection.
- Qualify HTTPS access through the relay from a network-isolated Ubuntu process.

## Impact

High priority for gateway-scheduled strict OpenCode. This change depends on the existing host-owned relay and strict socket transport. Gateway worker selection, sandbox profile packaging and scoped credentials remain separate rollout gates.
