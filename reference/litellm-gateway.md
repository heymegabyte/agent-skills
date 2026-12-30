# LiteLLM gateway operator guide

Use `rules/agent-provider-policy.md` for authority and `bin/opencode-deepseek.sh` for client behavior. Verify the installed revision before relying on an example.

## Choose the route

The expected internal API base is `https://llm.megabyte.space/v1`. Confirm the effective OpenCode provider base and selected model before sending data. A model alias alone cannot identify the upstream deployment or account.

For an authorized, potentially billable smoke test, select one model from the repository root. Use the first for main work and the second for small tasks on the qualified Legion route.

```sh
bin/opencode-deepseek.sh run -m litellm/deepseek-v4-pro "reply OK"
bin/opencode-deepseek.sh run -m litellm/hybrid-coder "reply OK"
```

- Never route internal requests through Cloudflare AI Gateway. Customer applications follow their own production policy. A Cloudflare edge rule on the proxy hostname is a separate control.
- Keep frontier CLIs on subscriptions. The owner exception covers the proxy premium tier and `paperclip/auto` escalation to `paperclip/premium`. It grants no permission to export premium API keys to clients.
- Check server fallbacks as well as client selection. Stop on an unexpected provider, account or data boundary. Do not silently switch to a direct provider when the gateway fails.

## Supply a scoped credential

- For `litellm/*`, supply a scoped virtual key via `LITELLM_API_KEY` in the protected environment or the `get-secret` broker. Restrict models, routes, expiry, spend and rate limits to the job.
- For an explicitly chosen `deepseek/*` route, the launcher checks private native credentials before the environment or broker. That credential cannot establish gateway access.
- Keep master credentials and encryption material in the administrative secret store. Never paste them into commands, client files, tickets or traces. Restrict console access and verify authentication separately.
- During planned rotation, provision a replacement, verify it with the intended client, revoke the previous key and confirm rejection. Revoke compromised credentials immediately and investigate exposure.

## Verify the client path

1. Record the client version, gateway release, route, time and sanitized request IDs. Readiness at `/health/readiness` only checks service readiness.
2. With owner authorization, verify anonymous model discovery is denied and the scoped client can discover its allowed model. Distinguish a proxy authentication rejection from an edge challenge.
3. Discovery does not prove inference. Run a bounded synthetic request with the same approved client. Verify output, exit status, actual upstream route and usage. Record each unavailable result as unverified.
4. For a 403, correlate the request with gateway and Cloudflare events. Keep authentication intact. The owner must confirm supported profiles and rollback before any edge adjustment.
5. For throttling, respect cooldowns and cap attempts and total elapsed time. Stop on authentication or policy errors. Check key scope and budget before retrying.

## Change and recover the service

- Capture the approved image digest, config revision, secret references and database recovery point privately. Check release compatibility, migrations and restore procedures before rollout.
- Validate configuration against the installed release. Test pool selection, cooldowns, timeouts and every permitted fallback with synthetic failures in isolation.
- Verify per-key spend using the applicable model prices. Check shared counters across replicas and simulate datastore loss. Block new traffic if mandatory authorization or limits cannot be enforced.
- Keep sensitive prompts out of shared caches. Before enabling caching, test tenant separation, expiry, deletion and cache misses after changes to model or access policy.
- Restrict metrics access. Track latency, denials, fallback rate and spend without prompt bodies or credentials. Verify sanitized callbacks with synthetic markers and check for duplicate events.
- Keep Langfuse enabled with the 2500 ms timeout, circuit breaker and fail-open tracing in `bin/lib/langfuse-safe.ts` for direct calls. Test proxy callbacks separately. A tracing outage must never disable access controls.
- Roll out to a limited audience, then repeat the client checks. On regression, stop expansion, restore the compatible image and configuration, follow the tested database recovery plan if needed and repeat the checks. Keep revoked keys revoked.

## Historical evidence

- The 2026-10-29 and 2026-10-30 notes described a Coolify deployment with Postgres, Redis, a multi-key DeepSeek pool, cross-provider fallbacks and a Flash small model. Treat pool sizes, budgets, aliases and host settings as historical observations. Verify each runner independently.
- The [2026-11-29 client record](../openspec/changes/reconcile-litellm-machine-client-policy/evidence.md) reports anonymous rejection and successful authenticated discovery and inference. The [owner investigation](../openspec/changes/reconcile-litellm-machine-client-policy/tasks.md) remains open. Those results establish neither current access nor permission to change edge policy.

## Operator references

- [OpenCode model selection](https://opencode.ai/docs/models/), [virtual keys](https://docs.litellm.ai/docs/proxy/virtual_keys), [secret lifecycle](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)
- [Service health](https://docs.litellm.ai/docs/proxy/health), [Browser Integrity Check](https://developers.cloudflare.com/waf/tools/browser-integrity-check/), [administration](https://docs.litellm.ai/docs/proxy/ui)
- [Routing](https://docs.litellm.ai/docs/routing), [fallbacks](https://docs.litellm.ai/docs/proxy/reliability), [production configuration](https://docs.litellm.ai/docs/proxy/prod), [caching](https://docs.litellm.ai/docs/proxy/caching), [logging](https://docs.litellm.ai/docs/proxy/logging)
