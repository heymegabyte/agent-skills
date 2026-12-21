## Why

Thin consumers often import only a shared package. The router recognizes the common scope but misses the capability that it already detects for direct upstream dependencies. A consumer of `@theme.tools/agent-ui` can therefore miss the matching platform guidance.

## What Changes

- Match specific platform packages to existing concerns in the local project fingerprint.
- Test direct and wrapped dependencies, nearby names and real catalog selection without contacting any provider.

## Capabilities

### New Capabilities

- `route-shared-platform-dependencies` covers package-derived routing.

## Impact

Additional path matches compete under the existing context budget. The catalog already discovers this Python test through its unassigned test pass.
