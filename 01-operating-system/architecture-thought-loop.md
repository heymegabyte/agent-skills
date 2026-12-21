---
name: "Architecture Thought Loop"
description: "Review architecture decisions with 30 checks for user needs, constraints, state transitions, delivery risk and verification. Record evidence and revisit assumptions when facts change."
version: "2.1.0"
updated: "2026-12-21"
---

# Architecture Thought Loop

Use these checks for a material design decision. For a narrow repair, follow the focused plan from [the operating skill](SKILL.md).
Record why a check is irrelevant when its omission could affect acceptance. Preserve the user's requested outcome throughout.

## Phase 0 — Establish constraints

### 1. Pre-mortem

- Imagine a failed launch. Consider adoption, reliability, trust, delivery and cost.
- For each credible failure, identify the earliest observable warning, its owner and the action that prevents harm.

### 2. Inversion

- State a condition that would make success impossible. Turn it into a negative test.
- For example, try reading another tenant's record with a valid account. Require denial without exposing the record.

### 3. Scope and authority

- Write down the requested outcome, required behavior, protected data, exclusions and actions already authorized.
- Track unresolved choices separately. A new idea cannot cancel a requirement or authorize external effects.

### 4. Constraint inventory

Record the plan, region, compatibility date, observed use and source date. Recheck these examples against the target account.

- [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) separate CPU time, memory, Worker upload size and individual static asset size.
- Compare the uncompressed Worker upload with the Worker limit. The 25 MiB individual static asset limit applies to a different artifact.
- [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) distinguish per-database capacity from account storage. Measure scans using [query plans](https://developers.cloudflare.com/d1/best-practices/use-indexes/).
- [KV reads](https://developers.cloudflare.com/kv/concepts/how-kv-works/) can return stale values. Define tolerable staleness and use a consistent authority for revocation and balances.
- Check required [R2 operations](https://developers.cloudflare.com/r2/api/s3/api/) individually. Record the storage class, expected object size and retention.
- Confirm the budget, launch window, existing traffic and likely peak. Label estimates and identify who can revise them.

### 5. Competitive snapshot

- When the decision concerns the market, use the [project research rubric](../rules/competitor-research.md). Include the user's current workaround.
- Compare the same task, plan and audience. Record dated URLs, observed friction, unavailable evidence and the benefit the design will test.

## Phase 1 — Describe the work

### 6. User stories

- Identify the actor, task and observable benefit. Include access requirements and recovery from a rejected action.
- Give each story a testable result. Clarify vague benefits against the request before changing scope.

### 7. Decomposition

- Map each requirement to one accountable change, its dependencies and an acceptance check. Inspect the map for gaps and duplicate writers.
- Shared behavior belongs with its canonical owner. Reuse it across distinct stories without losing their separate tests.

### 8. User journeys

- Trace entry, first useful outcome, return visit and exit. Include sign-in, payment, referral or cancellation when the product requires them.
- For every step, record the precondition, action, visible result and next valid action. Include interruption and resumption.

### 9. Data flow

- Follow each field through collection, validation, storage, transformation, display, export and deletion where applicable.
- Mark trust boundaries, tenant keys, access checks, retention and redaction. Include caches, queues, logs and backups.

### 10. State machines

Map events, guards, side effects and recovery paths. Separate account access, subscription and invoice state.
These selected [Stripe invoice transitions](https://docs.stripe.com/invoicing/integration/workflow-transitions) include a failed payment that leaves the invoice open.

| From | Event | To |
| --- | --- | --- |
| `draft` | Finalize | `open` |
| `open` | Payment fails | `open` |
| `open` | Payment succeeds | `paid` |
| `open` | Void | `void` |
| `open` | Mark uncollectible | `uncollectible` |
| `uncollectible` | Payment succeeds | `paid` |
| `uncollectible` | Void | `void` |

Test duplicate and late events against current provider state. Handle [subscription states](https://docs.stripe.com/billing/subscriptions/overview) separately before changing access.

## Phase 2 — Choose contracts and failure behavior

### 11. API contract

- Describe inputs, outputs, permissions, stable error codes and versioning. Validate untrusted input with [Zod](https://zod.dev/basics).
- Keep storage-only fields such as tenant boundaries, reconciliation keys and audit metadata private. Test response serialization.

### 12. Error handling

- Preserve safe form input on validation failure. After session expiry, reauthenticate and recheck authorization before resuming.
- Bound [retryable operations](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2) by deadline and attempt count. Honor Retry-After where applicable and use backoff with jitter.
- For an uncertain payment, reconcile the original operation. For supported retries use the same [idempotency key](https://docs.stripe.com/api/idempotent_requests) and parameters.

### 13. Alternative designs

- Compare viable approaches including the existing system. Use the same criteria for correctness, operability, cost and delivery risk.
- Record the strongest counterargument, the deciding evidence and what new observation would change the decision.

### 14. Reversibility

- Identify changes that affect stored data, public contracts, customer access or vendor commitments. Estimate recovery time and data loss.
- Define a rollback trigger and rehearse recovery before an irreversible migration. Document a forward repair when rollback cannot restore state.

### 15. Dependencies

- Check existing shared libraries first. Evaluate maintenance, licensing, supply-chain risk and measured bundle impact for any new dependency.
- Test [Workers API support](https://developers.cloudflare.com/workers/runtime-apis/nodejs/) with the actual compatibility date and flags. Exercise the runtime path behind each import.

## Phase 3 — Verify product quality

### 16. Simplicity

- Remove duplicate implementation and unnecessary handoffs. Run the original acceptance checks after each simplification.
- Preserve requested features, accessibility, recovery, privacy and operational controls.

### 17. Performance budget

- For fleet web work use React 19, Vite and `@theme.tools/ui` under [shared conventions](../CONVENTIONS.md).
- Measure transferred JavaScript, images, fonts, main-thread work and third-party costs per route. Separate initial load from deferred work.
- Set thresholds from the project budget. Compare lab results under repeatable conditions and check [field metrics](https://web.dev/articles/vitals) when available.

### 18. Threat model

- Use [STRIDE](https://owasp.org/www-community/Threat_Modeling) at each trust boundary. Consider impersonation, tampering, disputed actions, disclosure, resource exhaustion and privilege escalation.
- Pair each credible threat with a control, negative test and detection signal. Redact private data from evidence.

### 19. Accessibility

- Design semantic structure, accessible names, keyboard order, visible focus and announced errors before styling.
- Walk the task with a keyboard and screen reader. Combine manual review with automated checks against [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

### 20. Responsive layout

- Start with constrained space, long labels, zoom and real content. Preserve the required action as space changes.
- Test [reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) at 320 CSS pixels for vertically scrolling content. Document any essential two-dimensional regions.

## Phase 4 — Design information

### 21. Content first

- Draft the actual headline, primary action, empty state, success message and recovery text. Validate claims against the implemented behavior.

### 22. Search intent

- For public pages, compare user language with [helpful content guidance](https://developers.google.com/search/docs/fundamentals/creating-helpful-content). Make titles descriptive and distinct.
- Choose [image alternatives](https://www.w3.org/WAI/tutorials/images/decision-tree/) by purpose. Use `alt=""` for purely decorative images. Avoid inserting keywords by default.

### 23. Copy hierarchy

- Give the page a clear purpose and group related information under [descriptive headings](https://www.w3.org/WAI/tutorials/page-structure/headings/).
- Name actions by outcome. Tell users about charges or irreversible effects before confirmation.

## Phase 5 — Plan operations

### 24. Cost model

- Illustrative forecast for one D1 route. Replace the sample scan count with a measured value.
  - 20,000 requests per day × 150 rows read per request = 3,000,000 rows read per day.
  - Compare with the [D1 Free allowance](https://developers.cloudflare.com/d1/platform/pricing/) of 5 million rows read per day. That leaves 2 million before other account activity.
  - Add writes, index maintenance, retries, peak-day variation and storage separately. Validate estimates with actual usage.
- Model [Worker requests and CPU](https://developers.cloudflare.com/workers/platform/pricing/), [KV operations](https://developers.cloudflare.com/kv/platform/limits/) and [R2 storage and requests](https://developers.cloudflare.com/r2/pricing/) in their respective billing windows.
- Record the first exhausted limit, expected behavior, alert threshold and authorized response.

### 25. Failure modes

| Failure | Immediate behavior | Recovery proof |
| --- | --- | --- |
| Identity service unavailable | Deny operations requiring unverifiable privileges | Revalidate access and test a revoked account |
| Payment result unknown | Show pending and prevent a second charge | Reconcile the original provider object and deduplicate [webhook events](https://docs.stripe.com/webhooks) |
| Database unavailable | Stop writes and label any permitted stale public reads | Verify committed state before replay |
| Upload interrupted | Keep the operation pending | Verify object identity and integrity before marking complete |

### 26. Migration path

- Use measured query plans, capacity, consistency, recovery and portability needs to justify migration. Check indexes and query shape before moving storage.
- Rehearse backfill, validation, cutover and rollback on isolated data. Confirm [D1 recovery coverage](https://developers.cloudflare.com/d1/reference/time-travel/) on the actual plan.

### 27. Integration map

- List each external dependency with owner, data sent, authorization, rate limit, timeout, cost, retry policy and failure signal.
- Trace a real request through these boundaries. Confirm correlation IDs work without logging credentials or personal payloads.

## Phase 6 — Challenge the decision

### 28. Five whys

- Trace an assumption to its evidence. Stop at a verifiable cause or record the unknown and a test that could resolve it.

### 29. Second-order effects

- Ask what changes for support, abuse prevention, billing, accessibility and future migrations. Assign follow-up checks to affected owners.

### 30. Removal test

- Ask what would break if a component disappeared. Remove it only when acceptance, recovery and operational obligations still hold.
- Record proposed scope changes separately. Keep required outcomes in the delivery plan.

## Decision record

- Capture the decision, owner, scope, source dates, assumptions, rejected alternatives and reason for selection.
- Include the affected contracts, verification cases, rollback trigger, expected costs, open risks and next review condition.
- Reopen a decision when evidence changes. Bring unresolved acceptance gaps back to the [orchestrator](autonomous-orchestrator.md).

### Example — interrupted payment

- **Decision.** Keep the order pending when a create request times out. Store the operation identifier before sending and restrict access to its owner.
- **Reason.** A timeout leaves the provider outcome unknown. Reconcile the existing object and reuse the original key within the provider's supported window.
- **Verification.** In a [payment sandbox](https://docs.stripe.com/testing), simulate a lost response and a duplicate webhook. Confirm one charge, one fulfillment and a recoverable status page.
- **Recovery.** If reconciliation cannot establish the outcome, stop automated retries, preserve redacted evidence and route the order to its authorized reviewer.
