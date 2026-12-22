---
last_reviewed: 2026-11-11
superseded_by: null
name: "idempotency-by-default"
priority: 2
pack: "infra"
triggers:
  - "migration"
  - "provisioning"
  - "setup script"
  - "deploy"
---

# Idempotency By Default — Every Step Is Safe to Run Twice

Design scripts, migrations, provisioning and delivery for retries, concurrent execution and restart after partial failure.

## The rule

- Define the intended outcome and identify one logical operation. Scope keys to the authorized tenant, action and environment.
- Reject key reuse for different intent. Authenticate the caller and check ownership before returning a cached result.

- Enforce uniqueness in storage. Check-before-create alone races. Use a targeted conflict clause or conditional write.
- Track migrations by version and verify actual schema state. Existing tables can have incompatible definitions.
- Reconcile provisioning to declared state. Keep resumable checkpoints and avoid overwriting unrelated resources.

## External effects

- For providers supporting idempotency, persist the key before sending and reuse it across retries within the documented retention period.
- If an outcome is unknown, inspect provider state before retrying. Hold for review when repetition could duplicate an irreversible effect.
- For unsupported operations, retain a durable operation record and correlation ID. Do not promise exactly-once execution.

## Anti-patterns

- Avoid a new key per attempt, broad exception handling that treats every failure as a duplicate, and unguarded parallel writers.
- Test duplicate requests, changed parameters, conflicting tenants, interrupted writes and restart after downstream success.
