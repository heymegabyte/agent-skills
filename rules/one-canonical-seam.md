---
last_reviewed: 2026-12-21
superseded_by: null
name: "one-canonical-seam"
priority: 2
pack: "core"
triggers:
  - "architecture"
  - "identity"
  - "single source"
---

# One Canonical Seam Per Concern

Give each cross-cutting decision a named owner and one authoritative contract within its domain.

## The rule

- Identify the source of truth for each identity, value, configuration and policy. Define how derived copies refresh and expire.
- Keep external provider identifiers distinct from internal identities. Verify mappings and scope them to the correct tenant.
- Validate access at each entry point. A shared identifier alone grants no authority.
- Use adapters for platforms with different protocols. Caches, projections and read replicas must preserve the authoritative contract.
- Keep one write authority during migrations. Document reconciliation, rollback and retirement criteria before introducing a second path.

## Reference pattern

The historical desktop.tools design associated an account key with a user-specific Durable Object across clients.
Before reusing it, verify current account ownership, namespace bindings, tenant boundaries, recovery and revocation behavior.

## Verification

- Test that authorized consumers agree on the same value and that a different tenant cannot obtain it.
- Exercise stale replicas, missing mappings, migrations and rollback. Check for older callers before deleting compatibility paths.
- Generate derived counts and manifests from their owner. Use [drift checks](drift-detection.md) to detect divergence.
