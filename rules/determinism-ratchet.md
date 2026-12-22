---
last_reviewed: 2026-12-21
superseded_by: null
name: "determinism-ratchet"
priority: 2
pack: "core"
triggers:
  - "repeated correction"
  - "keeps happening"
  - "enforce"
---

# Determinism Ratchet

Move repeatable corrections into the most reliable enforcement mechanism that can distinguish the desired behavior from legitimate exceptions.

## The ladder

- Prefer a test, validator or hook for a precise invariant. Verify the mechanism actually runs in each intended client.
- Use a shared rule for a judgment that depends on authorization, context or risk.
- Use a skill for a reusable procedure with inputs, steps, verification and recovery.
- Keep one-time project decisions scoped to the request. Avoid turning a local choice into a universal requirement.

## When the same problem recurs

1. Confirm the underlying defect. Distinguish a repeated submission or changed scope from an ignored correction.
2. Find the canonical owner and any existing check. Capture a failing example, a passing control and a realistic exception.
3. By the third confirmed recurrence, encode a durable safeguard at the appropriate level. Reuse an existing check where possible.
4. Exercise the actual delivery path and a missing-tool case. A hook that never ran supplies no assurance.
5. Compare false positives and missed defects on identical inputs. Document limitations, ownership and recovery before enforcing a blocking check.

## Anti-patterns

- Never silence a failure by broadening permissions, disabling a protection or hiding an unavailable check.
- Repair a faulty gate at its source. Replace an obsolete gate only after checking coverage of the original requirement.
- Follow [validator checks](root-cause-validator-findings.md) and [scoped learning](prompt-as-training-signal.md).
