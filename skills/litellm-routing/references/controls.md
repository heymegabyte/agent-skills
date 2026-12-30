# LiteLLM checks in priority order

Use [the gateway procedure](gateway.md) for the source links, sample grants and test plan. Use isolated fixtures for denial, identity and failure cases. Record each observed result separately from proposed settings.

1. **Separate routes.** Verify the internal model client uses `https://llm.megabyte.space/v1` and ordinary shared tools use the primary Cloudflare MCP portal. Confirm no internal inference traverses Cloudflare AI Gateway.
2. **Confirm the deployed build.** Record image digest, enabled features, edition and migration state. Match each proposed setting to the running schema.
3. **Protect interactive subscriptions.** Inspect the approved launcher’s credential sources without exposing values. Confirm Claude Code, Codex and Gemini cannot silently switch to paid API sessions.
4. **Separate model and tool grants.** Check model-only keys use `no-mcp-servers`. Confirm the effective grant resolves to zero MCP servers after team and group inheritance.
5. **Check operator eligibility.** Require approved operator membership before presenting Composio. Verify the intended human and that the registry exposes zero Cloudflare profiles for this service.
6. **Select one upstream.** Confirm the `composio` selector resolves to a single verified server on the LiteLLM gateway. Stop if unknown or ambiguous.
7. **Separate authentication.** Verify protected `x-litellm-api-key` delivery at the gateway and per-human OAuth upstream. Confirm sanitized traces reveal neither credential.
8. **Deny implicit grants.** Confirm `allowAllKeys` is false. Inspect key, team, organization and additive groups in the [effective permissions](https://docs.litellm.ai/docs/mcp_control).
9. **Limit discovery.** Validate server `allowed_tools` and caller `mcp_tool_permissions` against paginated discovery. Flag newly advertised tools or changed schemas.
10. **Control nested actions.** For any approved multi-executor, verify a server-side policy rejects an out-of-scope tool slug, account and destination in a fixture.
11. **Isolate users.** Use two authorized test identities with distinct harmless fixtures. Confirm private results and refreshed OAuth sessions stay separated.
12. **Prove application access.** Within one Composio workflow, discover a permitted tool, load its schema, verify the active account and compare a benign read to the app.
13. **Prevent duplicate effects.** Simulate a timeout after an accepted operation. Verify the agent checks the existing receipt and provider state before another write.
14. **Verify proxy health.** Identify the responding service at readiness, distinguish an edge challenge from a proxy response and verify scoped model discovery independently.
15. **Prove the implementation model.** Through the approved OpenCode launcher, run a bounded authorized synthetic request. Confirm actual deployment, output, exit status and usage.
16. **Exclude stale compute.** Review every alias and fallback. Check Legion capacity, authenticated inference, tunnel and identifier before using the hybrid alias. Keep Kasm ahead of any Omen indexing work.
17. **Keep visual review capable.** Verify UI review routes to an approved vision-capable client. Do not send screenshots to a text-only implementation worker.
18. **Bound premium escalation.** On an approved test, compare routine and complex routing. Account separately for classifier use and premium inference.
19. **Map upstream credentials.** Map each observed deployment ID to a non-secret provider key alias and billing pool. Record ambiguous mappings as unknown.
20. **Check provider balances.** Verify available credit, expiry, source and last successful refresh for each pool. Count shared credit once.
21. **Stop stale or depleted routes.** Inject stale balance, expiry and zero credit into a fixture. Confirm only independently eligible funded deployments remain available.
22. **Validate fixed resets.** Check three consecutive scheduled UTC boundaries across February with [the 30-day checker](../scripts/check_reset.py). Confirm each interval is exactly 720 hours.
23. **Enforce scoped limits.** Compare key, user, team and proxy budgets with Paperclip authority. Verify a blocked budget remains blocked during a simulated datastore outage.
24. **Bound parallel cost.** Size Orca or native worker concurrency against available quota, spending reservations and review capacity. Check counters across replicas.
25. **Test failure handling.** Simulate rate limiting and an unavailable provider. Confirm the total timeout, retry cap, cooldown and allowed [fallbacks](https://docs.litellm.ai/docs/proxy/reliability).
26. **Reconcile metrics.** Compare requests, tokens, failures, latency and priced spend by client alias and provider deployment. Explain differences from billing and Paperclip records.
27. **Protect telemetry.** Use a synthetic marker to check callback redaction, restricted metrics access and duplicate events. Ensure tracing outages leave access checks active.
28. **Partition caches.** Verify tenant separation, expiry and cache misses after policy or model changes. Keep private tool and session data out of shared caches.
29. **Test revocation.** For an approved rotation, verify the replacement with the intended client. Confirm the retired grant stops working without widening other identities.
30. **Prove recovery.** Compare one pilot client with the baseline. In staging verify a compatible restore, preserved revocations and repeatable model and MCP checks.
