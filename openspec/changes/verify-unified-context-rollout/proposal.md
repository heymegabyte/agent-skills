## Why

The fleet needs evidence routing that reduces context while preserving source fidelity, command semantics, and reproducible handoffs.

## What Changes

Carry the prior changes through a real bounded OpenSpec canary, paired evaluation and authorized per-target rollout using existing fleet reporting.

## Capabilities

### New Capabilities

- `verify-unified-context-rollout`

## Impact

Dependencies: define-context-routing-contract, qualify-local-context-tooling, preserve-portable-context-evidence.

Verification: Host/profile matrix, paired measurements, canary with independent review, rollback, upstream maintenance and exact published revisions.

The fleet launcher owns the Claude checkpoint graph registration for bound tasks. It must validate the same workspace and durable checkpoint binding as Codex, preserve strict MCP configuration, and refuse an unbound provider fallback. Provider-backed verification follows the launcher contract tests.

The strict OpenCode route shall derive the task graph registration from the same host checkpoint binding as Claude and Codex. The launcher shall preserve the pinned model and operator configuration, merge the graph registration with its managed RTK overlay, and retain the graph when RTK is disabled. The bound task shall remain on its strict route.

The strict OpenCode graph registration must accept the pinned profile's native JSONC format. Probe the parsed profile for duplicate graph declarations without modifying it. Preserve URL strings and fail before worker launch on malformed JSONC or conflicting graph registrations. The acceptance fixture should use a commented profile with trailing commas.

Extend the existing loop compatibility review to all three context tools. Reuse the context contract task and recorded per-profile canaries when pins or harness APIs change. Include canonical policy and OpenCode launcher checks in the repeatable local task. Existing schedules continue to own recurring review.
