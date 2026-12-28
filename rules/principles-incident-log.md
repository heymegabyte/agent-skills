---
name: "principles-incident-log"
priority: 2
pack: "reference"
triggers:
  - "missed principles"
  - "principles incident log"
  - "foundational gaps"
  - "missing rules"
  - "principle audit"
paths:
  - "concern:observability"
last_reviewed: 2026-12-21
superseded_by: null
---

# Principles Incident Log

The [June 18, 2026 audit](https://github.com/heymegabyte/agent-skills/blob/615b3446e86883b01933ae93d670f1166aaed8f4/rules/principles-incident-log.md) identified fifteen gaps and later incidents. Counts below are historical observations. Follow the linked procedures and verify assumptions in the target environment.

## 1. One-Way vs Two-Way Doors (Reversibility-First Decision Making)

- Test whether restoring the old version also restores user data and external effects. For irreversible decisions, establish authority and a recovery plan first. See [[one-way-two-way-doors]].

## 2. State Is the Enemy — Push to DOs or Eliminate

- Keep mutable request data out of Worker globals. Use a Durable Object for coordinated state when a stable identity and serialization are required. See [[state-is-the-enemy]].

## 3. Production Observability Default-On (Every Worker Ships Telemetry from Line 1)

- Exercise one known failure and locate the corresponding trace or log. Review redaction, retention and sampling before increasing volume. See [[production-observability-default-on]].

## 4. Cost-Per-Request Accountability

- Estimate cost per successful outcome including compute, storage, downstream calls and retries. Compare with actual usage at the applicable plan rates. See [[cost-per-request-accountability]].

## 5. Fail Fast in Build, Fail Soft in Prod

- Fail builds on invalid required configuration. Use explicit validation results such as Zod's `safeParse` to reject malformed input. Deny access when authorization fails. See [[fail-fast-build-fail-soft-prod]].

## 6. Sync UI, Async Backing (Optimistic UI + Queue Truth)

- Show pending work immediately. Confirm acceptance after durable enqueue. HTTP 202 leaves completion unresolved. Deduplicate retries and surface terminal failures. See [[sync-ui-async-backing]].

## 7. Vendor Risk Tiering (Load-Bearing vs Replaceable)

- Identify which customer workflows stop during a dependency outage. Exercise recovery and verify export or substitution before promising a fallback. See [[vendor-risk-tiering]].

## 8. TTFR (Time-to-First-Render) as North-Star UX Metric

- Define local render milestones explicitly. Measure field LCP, INP and CLS separately to catch late content, slow interactions and layout shifts. See [[ttfr-north-star]].

## 9. Customer-Facing Changelog Discipline

- Describe visible behavior changes, affected versions and actions customers must take. Verify availability before announcing a rollout. See [[customer-facing-changelog]].

## 10. Backwards-Compatibility Removal Cadence

- Check published compatibility commitments and remaining consumers. Exercise migration and rollback before removing an interface. See [[backwards-compatibility-removal-cadence]].

## 11. Hardware-Aware Programming (Cache/Batch/Dedup at Every Layer)

- Measure the bottleneck first. Verify cache isolation, invalidation and stale behavior before trading freshness for latency. See [[hardware-aware-programming]].

## 12. Documentation-as-Code (Prose Docs in Source, Versioned with the Code)

- Change examples alongside the implementation and exercise them against the same revision. See [[documentation-as-code]].

## 13. Refund Automation (Stripe/Square Dispute + Refund Rules)

- Follow [[payments]] for refunds and disputes. Require explicit policy authority before issuing a refund or accepting a dispute.
- Check existing refunds, dispute state and remaining balance. Reconcile provider status and reuse the operation's idempotency key where supported before retrying.

## 14. Data Residency / Sovereignty by Default

- Inspect actual D1 and R2 jurisdictions separately from placement hints. Review processing, transfers and contractual obligations with the responsible owner.
- A missing flag alone cannot establish a legal violation. A selected jurisdiction alone cannot establish compliance. See [[data-residency-by-default]].

## 15. Inverted Abstraction Pyramid (Shallow Common, Deep Specialized)

- Keep the common path short and load specialized material on demand. Test discovery and relative resource paths in the shipped package. See [[inverted-abstraction-pyramid]].

## Original priorities and extraction status

The June audit ranked observability, request state, failure handling, reversibility and residency highest, in that order. Entries 1–15 now identify their respective rules or reference material.

## 16. Reserved

The original audit left this number unused. Keep the numbering stable for existing citations.

## 17. Hook-Event Name Validation

- A June 18 attempt used `PreCommit` for a Claude Code hook. Check event names against the installed version and confirm registration.
- Select Bash by tool name and test a handler condition with positive and negative controls. See [[bash-matcher-guardrails]].

## 18. Router Drift Auto-Reconciliation

- The June audit reported registering 51 missing skills and finding zero stale entries. That result cannot establish present client coverage.
- Check source routing, distribution packs and generated mirrors separately. See [[router-drift-auto-reconciliation]].

## 19. Agent Connection-Drop Resilience

- Task #32 lost its connection after sixteen research calls without a saved deliverable. Save findings and verified changes incrementally.
- Inspect the worktree and reconcile pending external effects before retrying. See [[agent-resilience-discipline]].

## 20. Working Backwards (Press Release Before Code)

- The June checklist recorded 29 of 30 principles before adding [[working-backwards]]. The subsequent full count measured checklist coverage.
- Describe the customer outcome and demonstrate how to verify it before choosing an implementation.

## 21. Root-Cause Validator Findings Before Applying Fixes

- Task #61 attributed 1,134 orphan-handler reports to a validator misreading disabled code. Confirm the diagnosis with a minimal reproduction before changing handlers.
- Inspect the current parser in `bin/lib/mcp-tool-surface.mjs`. Run `node --test tests/mcp-tool-surface.test.mjs` and verify true violations remain detectable. See [[root-cause-validator-findings]].
