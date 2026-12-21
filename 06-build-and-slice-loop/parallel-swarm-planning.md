# Parallel planning and execution checks

Run `node bin/multi-swarm-orchestrator.ts "Update the README"` from the checkout for an advisory JSON plan. The scheduler in `bin/evidence-gated-orchestrator.ts` requires separately approved execution inputs.

## Read a plan

- The legacy fields `top15StrategiesEnabled` and `top15ActiveStrategies` list review topics. Apply only those relevant to the request. The list supplies no evidence of activation.
- A `worktreeSlot` and `portLease` are proposals. The planner reserves no resources. Use scheduler receipts to verify actual dispatch and each worker's outcome.
- Declare owned files as repository-relative paths or directory prefixes such as `src/features/**`. A trailing slash also marks a directory. Use forward slashes and avoid wildcards elsewhere.
- Ownership checks compare normalized, lowercased paths and directory boundaries. Overlapping writers require a dependency chain. Check symlinks and filesystem aliases at execution.
- The finish checklist lists targets. Coverage and viewport counts require measured evidence. No plan grants authority to deploy, purge caches or write to another repository.

## Fifteen planning checks

1. **Confirm request scope** — Preserve the request and separate required work from suggested improvements. Verify that the host actually loaded any prompt hook before relying on it.
2. **Research affected workflows** — Check primary sources and local constraints for each affected workflow. Record unresolved evidence and avoid adding unrelated product categories.
3. **Select relevant reviewers** — Inspect the proposed quorum in `bin/scrum-deliberation-quorum.ts`. Confirm availability and capacity before dispatch.
4. **Check provider capabilities** — Route architecture, implementation and visual review according to the active policy. Verify the chosen client's capabilities and record substitutions.
5. **Define change ownership** — Give one owner responsibility for each OpenSpec change, its contracts, tests and evidence. Record dependencies before proposing concurrent work.
6. **Route bounded implementation** — Use OpenCode with DeepSeek for suitable independent changes under the approved provider configuration. Retain review and verification requirements.
7. **Verify worktree ownership** — Inspect `bin/worktree-pool.sh status`. Confirm a lease and registration before writing. Preserve dirty, locked or unverified checkouts. Keep mutable caches isolated.
8. **Reserve runtime resources** — Confirm actual port binding, separate local data directories and available browser capacity. Reconcile collisions before starting dependent tasks.
9. **Review critical changes independently** — Assign a reviewer to challenge the proposed behavior and reproduce failures. The change owner applies corrections.
10. **Preserve ownership through verification** — Keep implementation and acceptance with the assigned owner. If a handoff is necessary, record the checkpoint and reconcile unfinished effects first.
11. **Verify shared library ownership** — Check the current shared package catalog, affected consumers and release authority before proposing reusable changes.
12. **Plan browser journeys** — For interactive work, map the six viewport targets to applicable interaction states and actual user journeys. Capture failures, screenshots and untested combinations.
13. **Check integration boundaries** — Inspect changed paths, imports, contracts and negative controls against the acceptance criteria. Recheck the combined revision after integration.
14. **Keep documentation aligned** — Update examples and operational guidance with each change. Assign independent documentation work only when its paths and dependencies permit it.
15. **Verify authorized releases** — Confirm the release owner, revision, deployment target and rollback procedure. Verify live behavior after an authorized release and update only affected consumers.

Use `node --test tests/swarm-plan-boundaries.test.ts tests/task-planning.test.ts` to verify the advisory contract. See [Git worktrees](https://git-scm.com/docs/git-worktree), [Node server binding](https://nodejs.org/api/net.html) and [Cloudflare Browser Run](https://developers.cloudflare.com/browser-run/playwright/) for runtime checks.
