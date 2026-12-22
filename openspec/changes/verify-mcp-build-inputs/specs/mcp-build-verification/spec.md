## Purpose

Detect inconsistent build inputs and unexpected distribution files before accepting a generated MCP server. Verify lock metadata separately from compilation and byte comparisons.

## ADDED Requirements

### Requirement: Required lock sources

The build planner SHALL require regular files for both generated lock sources and reject inconsistent explicit identities before installation.

#### Scenario: Second reference disappears

- **WHEN** the PostHog hardened lock is missing or linked
- **THEN** planning fails even when the Resend graph is intact

#### Scenario: Optional overrides

- **WHEN** another generated package omits a lock
- **THEN** a compatible manifest may share the graph but any present override must validate

### Requirement: Regular tracked distribution

The comparison SHALL verify the exact regular file set on both sides before accepting identical bytes.

#### Scenario: Redirected output

- **WHEN** either copy of a compiled module or its distribution directory is a symbolic link
- **THEN** verification rejects it even if the target has matching bytes
