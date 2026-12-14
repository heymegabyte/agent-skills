---
last_reviewed: 2026-12-14
superseded_by: null
name: 'model-routing'
priority: 2
pack: 'ai'
triggers:
  - 'opus'
  - 'sonnet'
  - 'haiku'
  - 'claude model'
paths:
  - '.claude/agents/**'
  - '.claude/settings.json'
  - '**/opus-quota*'
---

# Model Routing

Select the least expensive approved model that meets the task's acceptance criteria. Verify the effective model, available tools and context before assigning work.

- [Agent provider policy](agent-provider-policy.md) governs internal work. Launch Claude Code and Codex through `bin/with-subscription-cli.sh` using subscriptions. Keep product API keys out of internal sessions.
- Keep architecture, OpenSpec authorship and acceptance with authorized frontier agents. Delegate bounded routine implementation to OpenCode with DeepSeek.
- The version headings below identify existing references. Check [model capabilities](https://platform.claude.com/docs/en/about-claude/models/overview), [retirements](https://platform.claude.com/docs/en/about-claude/model-deprecations) and the selected client's model picker before use.

<a name="fable-5-claude-fable-5--frontier-newest-runtime-confirmed"></a>

## Fable 5 (`claude-fable-5`) — frontier

- Consider for difficult reasoning only after confirming access and usage terms for the specific account. An agent profile cannot establish entitlement.

## Opus 4.8 (`claude-opus-4-8`) — flagship

- Use the local `opus` tier for architecture, high-impact review and synthesis. Check the resolved version before relying on a specific capability.
- For version changes, test representative requests, tool calls and failure paths against the [migration guide](https://platform.claude.com/docs/en/about-claude/models/migration-guide). Keep a verified rollback target.

## Opus 4.7 (`claude-opus-4-7`) — fallback

- Use only where still supported. Recount representative inputs when changing tokenizers. Compare cost and quality with the actual workload.
- Verify [thinking controls](https://platform.claude.com/docs/en/build-with-claude/adaptive-thinking) for the selected provider. Check compatibility before carrying over a manual thinking budget.

## Opus 4.6 (`claude-opus-4-6`)

- Treat this as a historical fallback candidate. Confirm availability in the target environment before selecting it for recovery.

## Sonnet 4.6 (`claude-sonnet-4-6`)

- Use the local `sonnet` tier for approved specialist work or an allowed subscription fallback. Verify context, tool and output limits for that session.

## Haiku 4.5 (`claude-haiku-4-5`)

- Use the local `haiku` tier for bounded transformations, classification and first-pass summaries when allowed. Review consequential conclusions with a frontier agent.

## Provider portability (Anthropic ↔ DeepSeek)

- Keep shared agent and slash-command tier selectors portable with `opus`, `sonnet` and `haiku`. Store provider-specific pins in the appropriate deployment or evaluation profile.
- Claude Code can resolve [aliases and context suffixes](https://code.claude.com/docs/en/model-config) differently across providers. Inspect effective session settings after applying overrides.
- DeepSeek documents its own [Anthropic-compatible mappings](https://api-docs.deepseek.com/guides/anthropic_api/). They apply to that endpoint only. Keep internal implementation on the approved OpenCode route.
- Treat `model_fallback` and `effort_fallback` as local conventions. Check the launcher that consumes them and the client's [supported subagent fields](https://code.claude.com/docs/en/sub-agents).

## Tri-Harness DeepSeek & Ollama Offload (`claude` + `codex` + `opencode` via Claw Router `cr` & LiteLLM Gateway `https://llm.megabyte.space`)

- Check [fleet policy](../control-plane/FLEET.md) and the host profile before choosing a route. A local profile name alone cannot prove its destination or readiness.
- Claude Code and Codex retain their subscription roles. Check [Claude settings precedence](https://code.claude.com/docs/en/settings) and [Codex profile rules](https://developers.openai.com/codex/config-advanced/) before diagnosing a mismatch.
- Use `bin/opencode-deepseek.sh` for approved OpenCode launches. Confirm the [provider/model identifier](https://opencode.ai/docs/models/) for that installation.
- `litellm/deepseek-v4-pro`, `litellm/deepseek-flash` and `litellm/hybrid-coder` are local routing examples. Verify [gateway mappings](https://docs.litellm.ai/docs/proxy/configs) and [installed Ollama models](https://docs.ollama.com/api/tags).
- For local-only data, confirm that every fallback stays local. Keep internal CLI traffic outside product Cloudflare AI Gateway routes.

## DeepSeek rail routing + cache pre-warming (issue #6)

- `bash bin/deepseek-routing.sh agent-coverage` checks named targets. Compare its counts with the full inventory below. Investigate parser differences before editing valid aliases.
- `bash bin/deepseek-routing.sh resolve architect` checks a local mapping. The helper maps `opus` to `deepseek-v4-pro` and `sonnet` or `haiku` to `deepseek-flash`. A mapping grants no architecture authority.
- `warm` can issue a billable request. Restrict it to an approved, reusable prefix free of private instructions and credentials. Keep the endpoint, model and prefix consistent with the intended workload.
- `DEEPSEEK_WARM_TTL` controls the local stamp lifetime. A stamp cannot establish [provider cache retention](https://api-docs.deepseek.com/guides/kv_cache/). Compare observed hit and miss tokens with a baseline.
- Treat `bin/deepseek-cost-model.py` output as a workload estimate. Reconcile with actual metering and [provider rates](https://api-docs.deepseek.com/quick_start/pricing/) before budgeting.

## Retired models (requests error)

- Check the provider's dated retirement schedule and, for product APIs, the [available model list](https://platform.claude.com/docs/en/api/models/list).
- Run `bash bin/check-deprecated-models.sh` for known stale references. Check the actual error before attributing a failure to retirement.

## Never

- Avoid premium agents for routine formatting, changelogs or trivial edits.
- Keep architectural decisions, sensitive review and final acceptance out of low-cost triage tasks.

## Agent routing

Edit the agent frontmatter first. Reconcile the three lists with `bash bin/check-agent-routing.sh` and validate fallback declarations with `bash bin/check-agent-fallback.sh`. Require both checks to cover the same Opus inventory.

- **Opus** — architect, ceo, completeness-checker, computer-use-operator, incident-responder, meta-orchestrator, performance-profiler, security-reviewer
- **Sonnet** — a11y-auditor, accessibility-auditor, appsec, backend-engineer, browser-operator, content-writer, database-engineer, deploy-verifier, devsecops, finops, full-stack-engineer, fullstack-engineer, growth-strategist, hr, hr-director, information-architect, media-orchestrator, migration-agent, model-router, motion-choreographer, performance-engineer, product-manager, qa-verification, refactorer, release-manager, resource-broker, seo-auditor, sre, support-dispatcher, swarm-dispatcher, technical-writer, test-writer, theme-tools-designer, theme.tools-designer, ui-designer, ui-ux-designer, visual-qa
- **Haiku** — changelog-drafter, changelog-generator, code-simplifier, cost-estimator, dead-code-remover, dependency-auditor, formatter, renamer, summarizer, transcriber

## Quota-aware routing

- Follow [quota fallback policy](opus-quota-fallback.md). A selected Sonnet session, `~/.claude/.opus-disabled` and `CLAUDE_OPUS_DISABLED` are local inputs. Verify the actual child model after fallback.
- On throttling, respect the provider's [error and retry guidance](https://platform.claude.com/docs/en/api/errors). Record the affected route and reassess availability after the cooldown.
- Check [fast mode](https://code.claude.com/docs/en/fast-mode) and usage terms separately. Preserve required reviews and record any deferred decision.

## Effort parameter

- Use higher effort for difficult planning and review, moderate effort for routine analysis and low effort for simple transformations.
- Verify [supported effort levels](https://platform.claude.com/docs/en/build-with-claude/effort) before selecting `xhigh` or `max`. Availability varies by model and client.
- `python3 bin/effort-escalator.py classify "rename a variable"` tests the offline classifier. Its `low`, `medium`, `high` and `max` labels still require a compatible [OpenCode variant](https://opencode.ai/docs/cli/).

## Batch API

- For authorized product jobs, verify [batch limits and result handling](https://platform.claude.com/docs/en/build-with-claude/batch-processing), [pricing](https://platform.claude.com/docs/en/about-claude/pricing) and [cache eligibility](https://platform.claude.com/docs/en/build-with-claude/prompt-caching).
- Match results to stable request IDs. Retry only eligible failures. Confirm output limits for each selected model.

## Cloudflare Workers AI (`env.AI.run`)

- Verify the [AI binding](https://developers.cloudflare.com/workers-ai/configuration/bindings/), [model catalog](https://developers.cloudflare.com/workers-ai/models/) and account availability before deployment.
- The local Scout reference is `@cf/meta/llama-4-scout-17b-16e-instruct`. Validate the [input and output schema](https://developers.cloudflare.com/workers-ai/models/llama-4-scout-17b-16e-instruct/) for each use.
- Confirm an exact ID using [model search](https://developers.cloudflare.com/api/resources/ai/subresources/models/methods/list/). A precision suffix alone cannot establish support. Exercise a representative request in the target environment.

## Provider cost tiers (premium / mid-grade / instant)

These are product routing preferences. Verify capability, entitlement, retention and measured latency for every candidate.

- **Premium** uses authorized Anthropic or OpenAI product models for demanding reasoning or validated multimodal tasks.
- **Mid-grade** favors DeepSeek for volume generation. Check [gateway compatibility](https://developers.cloudflare.com/ai-gateway/usage/providers/deepseek/) for the required protocol and tools.
- **Instant** favors Workers AI for supported classification, moderation and embedding workloads. Check [model-specific costs](https://developers.cloudflare.com/workers-ai/platform/pricing/) and limits.
- Confirm [Unified Billing](https://developers.cloudflare.com/ai-gateway/features/unified-billing/) eligibility, fees and controls for the actual account before comparing with direct billing.

## Hierarchical orchestration

- A frontier owner defines the contract and reviews evidence. Assign independent, bounded implementation changes to authorized workers.
- Include scope, input sources, permitted tools, acceptance checks and a stopping condition. Confirm the resolved child model and permissions before depending on a specialist.

## Cloudflare AI Gateway Dynamic Routes (product runtime)

- Coordinate product route names across `megabyte-space` and `projectsites-dev`. Local conventions include `dynamic/fast`, `dynamic/standard`, `dynamic/premium`, `dynamic/vision` and `dynamic/bulk`.
- Confirm the [supported protocol](https://developers.cloudflare.com/ai-gateway/features/dynamic-routing/) before routing. Dynamic routes require Chat Completions-shaped input. Use a tested adapter for other message formats.
- Supply minimal [routing metadata](https://developers.cloudflare.com/ai-gateway/observability/custom-metadata/) such as `task_type`, `importance`, `budget_class` and `capability`. Exclude prompts and personal data.
- Version each policy. Test [route selection](https://developers.cloudflare.com/ai-gateway/features/dynamic-routing/usage/), fallback paths, timeout and budget limits. Record the effective version and routing reason with the trace.
