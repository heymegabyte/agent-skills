---
last_reviewed: 2026-12-21
superseded_by: null
name: "prompt-cache"
priority: 2
pack: "ai"
triggers:
  - "cache"
  - "preamble"
---

# Prompt Cache Optimization

Reuse stable, relevant instructions where the active client supports caching. Measure the effect on equivalent requests.

## Skill load order

- Follow the active instruction hierarchy and router. Preserve dependency order and use a deterministic tie breaker for peers.
- Load relevant skill bodies and references on demand. Skip retired categories and unrelated rules.
- Keep stable material ahead of changing examples and tool results where the client permits it. Correct stale instructions immediately.

## Provider boundaries

- Follow [provider policy](agent-provider-policy.md) for internal subscription sessions. Leave cache settings to the client unless it exposes a supported control.
- The [Claude API implementation guide](prompt-cache-strategy.md) applies to authorized product integrations. Never start paid requests to test this rule.
- [OpenAI prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching/) is automatic on supported models. Read its own usage schema and pricing.
- Keep secrets and unnecessary personal data out of reusable prompts. Verify provider isolation and retention for the intended data class.

## Cache mechanics

- A matching prefix can be reused only if eligible and available. Keep tools and their order stable while the task needs them.
- Put changing questions, timestamps and request identifiers after the reusable section. Never move untrusted input into privileged instructions.
- Preserve authorization checks and current facts even when they change the prefix. Avoid padding a short prompt or loading extra context for a discount.
- Give each worker the minimum sufficient brief. Verify reuse from that worker's usage when available.

## Verification

- Compare matched requests for latency, cached and ordinary input, cache writes, output and task quality. Record missing counters as unknown.
- Distinguish savings on a cache read from savings across the workload. Compare cold starts, repeated reads and expiry over a representative interval.
- Keep client-reported estimates separate from usage-based API charges and subscription limits.
