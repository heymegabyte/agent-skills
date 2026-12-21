## Why

The relay counts connection errors but silently closes a timed-out upstream. A client sees an empty disconnect in both cases. Routing tests also omit the wrapper path.

## What Changes

- Report upstream setup errors and timeouts distinctly before acknowledging a tunnel.
- Verify the selected OpenCode wrapper and exercise the relay through an isolated socket.

## Capabilities

### New Capabilities

- `validate-opencode-routing-evidence` distinguishes refused requests, unavailable upstreams and established tunnels.

## Impact

The existing provider allowlist, HTTP CONNECT authority and counter names remain unchanged. No service deployment is included.
