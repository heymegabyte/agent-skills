---
last_reviewed: 2026-11-11
superseded_by: null
name: "adversarial-twin-before-ship"
priority: 2
pack: "testing"
triggers:
  - "verify"
  - "review"
  - "before ship"
---

# Adversarial Twin — Independent Review Before Release

Challenge material changes with an independent review that tries to disprove a specific delivery claim.

## When it fires

- Review permissions, billing, customer data, destructive changes, accessibility and user-visible outcomes before declaring success.
- Choose a failure case, expected result, affected revision and observable evidence. Use approved isolated fixtures and synthetic tenants.
- Check the verifier itself with a deliberately failing control. Missing observations remain unknown.

## The rule

- Use distinct reviewers for correctness, data integrity, accessibility and recovery where appropriate. Keep fixes with the change owner.
- For thorough reviews use three to five independent perspectives where capacity permits. Record which reviews actually ran.
- If only a self-review is available, identify it explicitly and run separate negative controls. Never claim an independent review occurred.
- Respect [provider policy](agent-provider-policy.md). Route visual inspection to a supported multimodal provider and disclose untested surfaces.

## Resolve findings

- A single reproducible material defect blocks the affected claim regardless of vote count. Preserve the failing fixture and assign the correction.
- Compare divergent results against the same revision, account scope, fixture and environment. Recheck the original failure after repair.
- Verify valid behavior still works and report residual risks. A clean pass reduces uncertainty without guaranteeing completeness.
