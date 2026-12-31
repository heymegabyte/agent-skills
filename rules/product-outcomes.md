---
name: product-outcomes
priority: 1
pack: core
triggers: ["finish", "complete", "SaaS", "visual review", "product delivery", "data freshness", "unwired buttons", "unwired controls", "dead buttons", "buttons do nothing", "inspect the UI", "inspect the rendered UI", "verify acquisition"]
paths: ["*"]
---

# Product delivery from short prompts

- Apply to new and resumed products. For "keep going", recover the last authorized outcome and incomplete OpenSpec tasks. Preserve explicit limits, review-only mode and provider permissions.
- Read prior corrections and unresolved requests for this project. Infer reversible defaults from users, real data, existing commitments and competing workflows. Record assumptions and their evidence.
- For a blank repo, specify the first valuable outcome, return visit and operator workflow before scaffolding. Cover discovery, onboarding, core work, management, export, recovery and support where relevant.
- For an existing app, compare route and menu discovery, API definitions, jobs, production flags and previous promises against the spec. Add missing scenarios before grading completion.
- Build one OpenSpec row per observable outcome. Record role, entry, action, expected effect, proof source, failure case, owner and next step. Preserve unknowns and exclusions.
- Reconcile the rows with the delivery trace. Use pending, blocked or verified per outcome. A scaffold, test count, successful deploy or average score cannot close a row.

## Prove the user can finish

- Start at home with a synthetic tenant and mocks off. Exercise links, forms, menus, keyboard paths, filters, exports and destructive actions in isolated data. Check mobile reachability.
- For each enabled control, trace the real handler through authorization and the service to the expected effect. Verify durable changes by independent readback in a fresh session.
- For navigation and transient controls verify destination or actual state change. For jobs follow the event through completion and inspect the result. Reject success toasts with no effect.
- Test denial, invalid input, empty results, offline or failed requests and retry. Force one known failure to prove the verifier catches it. Check duplicate submissions and cross-tenant isolation.
- List disabled previews, hidden features and flags separately. Implement promised work within scope. Remove misleading claims. Record blocked dependencies without silently dropping the requirement.
- For acquisition, compare dated source checkpoints and distinct new IDs across scheduled runs. Reconcile inserts, updates, duplicates, deletions, rejects and lag by source and geography.
- Separate acquisition, enrichment, indexing and discoverability. Verify backlog recovery, alerts and searchable samples. Compare every visible count against a timestamped query with the same definition.

## Review the rendered experience repeatedly

- Capture real journeys across six breakpoints and applicable states, including sparse, dense, long text, loading, error, success, focus and reduced motion. Exclude headless work.
- Inspect screenshots and interactions with a visual reviewer. Evaluate hierarchy, typography, contrast, spacing, responsive layout, content credibility, motion, task effort and accessibility.
- Record each finding with route, state, viewport, severity, image and proposed fix. Fix shared causes in theme.tools. Recapture identical states and compare before and after.
- Reset the clean count after any fix. Require two consecutive fresh reviews without actionable improvements, including an independent pass and a different task or data set. Preserve residual risks.
- If rendering, access or review fails, record the blocker and continue independent work. Never count unavailable evidence as a clean pass.

## Prove shared capabilities

- Map each applicable capability to a published package, deployed consumer and real workflow. Check the live registry and source beyond the MCP catalog. Document exclusions.
- Keep static json-render composition inert. Bind interactive schemas through a typed action allowlist with server-side tenant and role checks. Test invalid actions and persisted outcomes.
- Prefer ProjectSites and Cloudflare Workers, D1, R2, Queues, Durable Objects and Workflows where justified. Specify tenancy, idempotency, retries, observability and rollback.
- Verify Svix or compatible webhook delivery at a controlled receiver, including duplicate handling, retry and replay. Distinguish protocol support from a configured service.
- Prove Nango connection, incremental sync and revocation. Separately invoke a scoped MCP tool and check its effect and denied access. A tool listing proves discovery only.
- For Activepieces, author a flow in the UI, trigger it, inspect run history, verify the downstream effect and recover a failed run. Reject adapters returning fixture success.
- Publish and migrate under release authority. Verify resolved package, running revision and real consumer outcome. Follow complete-saas-before-first-review.md for release gates.
