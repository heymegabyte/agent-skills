---
last_reviewed: 2026-12-21
superseded_by: null
name: "prompt-cache-strategy"
priority: 2
pack: "ai"
triggers:
  - "prompt cache"
  - "cache_control"
  - "cache breakpoint"
  - "anthropic cache"
  - "input token cost"
  - "cache hit"
  - "cache miss"
  - "warm cache"
paths:
  - "concern:ai-features"
---

# Prompt Cache Strategy

Use this guide for authorized Claude Messages API integrations. See [prompt cache optimization](prompt-cache.md) for shared client guidance.

## Eligibility

- Check the exact model and platform against the [cache minimums](https://platform.claude.com/docs/en/build-with-claude/prompt-caching).
  For example, the Claude API lists 1,024 tokens for Sonnet 4.6 and Opus 4.8, 2,048 for Opus 4.7 and 4,096 for Opus 4.6.
- Count the cumulative prefix through the intended breakpoint. A large changing suffix cannot make a short prefix eligible.
- Use [model-specific token counts](https://platform.claude.com/docs/en/build-with-claude/token-counting) when authorized. Recheck usage after a model change.

## Breakpoints and lifetime

- The prefix follows tools, system blocks and messages in that order. Mark the last stable block of each reusable segment.
- Use at most four breakpoints. Automatic caching uses a slot when it adds a breakpoint. Check support for top-level cache control on the actual platform.
- For mixed durations, place one-hour markers before five-minute markers. Avoid depending on silent correction of invalid requests.
- The 20-block lookup window can find previous writes. It cannot create a past write. Keep a marker on a stable boundary when appending many blocks.
- Review the [worked request](../reference/prompt-cache-strategy.md) before changing placement.

## Invalidation

- Changed tool definitions can invalidate every later prefix. Toggling web search or citations can invalidate the system and messages.
- Changes to tool choice can invalidate messages while preserving earlier segments. Inspect actual model behavior for images and thinking blocks.
- Compare serialized content, model, platform, cache scope and elapsed time. A file edit matters when the resulting request changes.
- Verify permissions independently on every operation. Cached context provides no authorization.

## Cache pre-warming

- Prefer reuse through normal traffic. Pre-warm only for an authorized workload with a measured latency benefit and a budget for extra writes.
- Where supported, `max_tokens: 0` avoids generated output. Check cache creation or read usage before assuming success.
- Exclude streaming, enabled extended thinking, structured output formats, forced tool selection and Message Batches from that zero-output request.
- Keep the reusable prefix identical to the subsequent request. A pre-warm adds an extra request to the cost comparison.

## Monitoring cache hit rate

- Count `input_tokens`, `cache_read_input_tokens` and `cache_creation_input_tokens` separately. Sum them for total input on this API.
- Divide aggregate reads by aggregate total input for the cached token share. Report an empty denominator as unavailable.
- Price creation by duration using the returned breakdown. Never add both the breakdown and its parent total. Track output and other charges separately.
- For zero reads, check minimum length, marker placement, prior completion, changed inputs and expiry. Avoid hardcoded expected hit rates.

## Pricing and break-even

- Verify [current rates](https://platform.claude.com/docs/en/about-claude/pricing) for the chosen model and deployment. Read multipliers vary by model.
- With write multiplier W and read multiplier R, a write followed by n reads costs W + n × R per prefix unit. Uncached cost is 1 + n.
- At R = 0.1, a five-minute write at 1.25 pays off after one read. A one-hour write at 2 pays off after two reads.
- Compare lifetimes using actual expiry and rewrite frequency. When both would yield identical hits, the lower write cost wins.
- For a request with 90% cached input, 10% ordinary input and no writes, R = 0.1 yields 81% input savings. Output remains separately priced.
