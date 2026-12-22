---
last_reviewed: 2026-12-21
superseded_by: null
name: "opus-quota-fallback"
priority: 2
pack: "ai"
triggers:
  - "quota"
  - "fallback"
  - "Claude rate limit"
  - "Opus usage limit"
---

# Opus Quota Fallback

Preserve the required capability, account boundary and user model choice during outages. Apply [[agent-provider-policy]] before changing providers.

## Diagnose the interruption

- Record the client, selected model, failed operation, status and retry guidance. Keep account identifiers, headers, tokens and raw prompts out of logs.
- Check whether an attempted operation completed before retrying. A timeout or disconnected stream can hide successful work.
- A 429 indicates rate limiting. Inspect the provider message for the affected scope. Respect Retry-After and actual reset information when supplied.
- Distinguish a model limit from account exhaustion, missing credentials, policy denial, context overflow and a transport outage. Each needs a different response.
- A local disable flag records a preference only where a launcher reads it. Preserve it. An absent flag cannot establish available quota.
- Use the client's usage display if available. Do not infer remaining capacity from a fixed weekly schedule, model name or previous session.

## Choose a permitted route

1. Honor explicit model restrictions. If authorized and available, try Sonnet on the same Claude subscription for work it can verify.
2. For frontier judgment, use an eligible Claude or Codex subscription session. For visual review prefer Gemini, then vision-capable Codex or Claude.
3. Assign independent throughput-safe changes through `bin/opencode-deepseek.sh` under the provider contract. Keep visual review on the frontier route.
4. If no suitable route remains, state the specific unavailable capability and continue independent work. Preserve pending verification and a resume point.

Use `bin/with-subscription-cli.sh` for Claude and Codex launches. It removes selected billing overrides. Verify the effective account and billing route separately.
Never enable paid overages, mint keys, switch accounts to evade limits or change permissions as an automatic response to quota errors.

## Verify the actual client

- `bin/with-subscription-cli.sh agy --version` checks the Antigravity executable. `bin/with-subscription-cli.sh agy login --status` checks its session.
- The wrapper allows those two Antigravity diagnostics only. Gemini CLI authentication, Antigravity authentication and loading GEMINI.md are distinct checks.
- Repository fields `model_fallback` and `effort_fallback` describe local preferences. Confirm that a dispatcher consumes them and that the host supports the requested settings.
- Check actual [Claude model controls](https://code.claude.com/docs/en/model-config) and [profile fields](https://code.claude.com/docs/en/sub-agents). Verify fast mode separately.
- For a retryable interruption use bounded backoff with jitter. If the retry delay exceeds the remaining deadline, record a resume point instead. Share the remaining time budget across attempts and reduce concurrency when throttled.

## Return to service

- Resume the same change owner when possible. For a necessary transfer, reconcile pending jobs and writes, record the handoff and release the prior owner first.
- Return to the preferred model only after fresh availability evidence and within the user's selection. Keep any manual restrictions intact.
- Report the effective route, verified results, unresolved checks and next retry information. Avoid projected quality percentages or fabricated reset times.
