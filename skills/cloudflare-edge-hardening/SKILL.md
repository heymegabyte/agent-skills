---
name: cloudflare-edge-hardening
description: "Use when hardening Cloudflare edge controls, WAF and origin access."
metadata:
  version: "1.1.0"
---

<!-- budget: ~1500 -->
# Audit Cloudflare edge policy

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

## Establish scope

- Run from the agent-skills checkout with Node 24. This local manifest reads no live zone state.

```bash
node bin/cloudflare-free-tier-hardener.ts --dry-run
```

- Expect `mode: "manifest-only"`, `applied: false` and zero hardened zones. Inspect the script for additional actions such as Speed Brain outside the settings count.
- Without that flag the script writes. Positional zone names restrict targets and skip gateways. Omitting names targets all active zones visible to the token and can update account gateways.
- Verify ownership, plan availability, current rules and rollback evidence first. Use least-privilege credentials and a scoped canary. Review partial failures before retrying.

## Review the thirteen policy areas

1. **Custom WAF rules**. Compare all five proposed rules with legitimate CMS, API and administrative traffic. Check quotas and existing phase rules.
2. **Rate limits**. Validate login path coverage, counting characteristics and shared-IP impact using [plan-specific limits](https://developers.cloudflare.com/waf/rate-limiting-rules/).
3. **Response headers**. Check browser behavior after transforms. The proposed Permissions Policy disables camera, microphone, payment and geolocation features.
4. **Caching**. Keep authenticated, API, webhook and MCP responses private. Verify [rule precedence](https://developers.cloudflare.com/cache/how-to/cache-rules/order/) and check an overlapping path such as `/api/private.webp`.
   - Reserve `/assets/` for public files. The rule uses `bypass_by_default` at the edge and `respect_origin` in browsers. Set immutable lifetimes at the origin only for versioned URLs.
   - Check bare `/api` and `/api/` routes. Outside these managed rules, default file extension caching and other custom rules still apply.
   - Resolve legacy managed cache conflicts explicitly. After authorized correction, purge affected edge entries and version mutable URLs already cached in browsers.
5. **Compression**. Test content types and negotiated response encodings for supported clients, including a request without compression.
6. **Configuration rules**. Email obfuscation applies to eligible HTML. Inspect any host-specific TLS exception separately. Prefer a valid certificate and Full (strict).
7. **Tiered Cache**. Verify topology and origin traffic after the change. Zone activation alone cannot prove a cache hit.
8. **Bot controls**. Check legitimate automation and AI crawler policy separately. Bot Fight Mode can affect monitoring and API clients.
9. **Leaked credentials**. Check the available detection signal and the rule acting on it. Keep credential data out of evidence.
10. **Client-side security**. Confirm plan support, script inventory visibility and the alert destination before claiming monitoring.
11. **DNSSEC**. Confirm the parent DS record and validating resolution. Coordinate any registrar change and rollback with the DNS owner.
12. **URL normalization**. The script requests Cloudflare normalization at both edge and origin. Verify route behavior and signed URLs before enabling it.
13. **Zone settings**. Review each supported value. Confirm HTTPS works on all covered subdomains before long-lived HSTS. Treat preload enrollment as a separate decision.

## Review AI Gateway and verify outcomes

- Review [logging](https://developers.cloudflare.com/ai-gateway/observability/logging/) scope, retention and privacy before enabling collection or classification. Confirm retry cost and duplicate side effects.
- Check the process exit code, `ok`, `limited`, per-zone failures and gateway totals. A prior conflicting rule requires explicit review. Preserve unrelated rules.
- Read back effective settings, verify representative browser and API journeys and record the tested zone, timestamp and recovery steps. Never infer fleet coverage from manifest counts.

## Delivery

For material work, follow [the parallel delivery workflow](../../rules/parallel-multi-swarm-orchestration.md).

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
