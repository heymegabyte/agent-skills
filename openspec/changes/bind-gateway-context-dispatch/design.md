## Scheduled dispatch and checkpoint ownership

The scheduled wrapper in `control-plane/fleet.py` holds the repository lock from worktree creation through publication. Its run report and bounded context packet carry operational evidence. The wrapper currently creates neither a durable graph checkpoint nor a durable task dispatch. A caller therefore needs to supply an exact checkpoint from the existing durable workflow, or create one through that workflow while it holds the lease. The presence of a context packet alone cannot authorize graph access.

The coordinator should allocate the authenticated RPC idempotency key before submission and associate it with the canonical session key and active durable dispatch. Record the task ID, dispatch attempt, repository, canonical checkout, checkpoint ID and expiry in coordinator-controlled state outside the worker checkout. Resolve the graph binary and state root from trusted host configuration. An RPC request may carry a correlation identity, while caller-provided paths or prompt content carry no authority.

## Admission and execution

Use the pinned OpenClaw harness attempt interface on an explicitly selected context-capable provider. The attempt receives the authenticated request run ID and session key before spawning a child. Look up the exact coordinator record, verify the current lease and dispatch attempt, and atomically consume the admission before handing trusted environment to the existing fleet launcher. Missing, expired, consumed, foreign-worktree and superseded records must yield no graph access. An indeterminate attempt must retain its consumption record so the coordinator can reconcile before retrying.

Use `context-graph-query` to validate the checkpoint and physical checkout. Pass the exact validated binding to the launcher so subsequent queries continue to enforce digest, policy, freshness and worktree checks. Keep the established CLI route for ordinary turns. The context-capable route must preserve the launcher model selection, native authorization, deadline, cancellation, reporting and raw exit status before admission on production. The pinned harness API is marked deprecated in the installed SDK, so verify its replacement contract before upgrading OpenClaw.

## Verification

Exercise the real scheduler-to-gateway route using a bounded leased task. Confirm that its first matching attempt reaches the existing launcher and records a completed graph call for the expected checkout. Reuse the request ID and test an expired lease, a different session key, a different worktree and a superseded checkpoint. Assert the number of launcher starts and graph calls as well as the RPC and launcher outcomes. Stage and compare the ordinary route before a live canary. Roll back by disabling the context-capable route and letting accepted runs drain.

## Worker filesystem boundary

The context-capable route needs an enforced host boundary before it can consume production admission records. The Ubuntu namespace probe supports prototyping an explicit mount allowlist: keep the admission directory and replay markers outside the worker namespace, expose a dedicated durable-state directory read-only for the graph guard so atomic checkpoint replacements remain visible, and mount only the intended worktree and report output writable for repository work. Specify any runtime-specific writable caches or profile paths separately. Use an isolated process namespace and verify provider egress and access to authenticated host services under the actual launcher. A shared host UID paired with directory mode alone is insufficient. Preserve the existing route until the compatibility and denial tests pass.
