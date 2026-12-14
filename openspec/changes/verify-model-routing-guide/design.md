## Decision

Use model version headings to locate existing references. Resolve the actual model and capabilities in the selected client or account. Keep internal permissions in the provider policy and customer routing in product configuration. No model setting, entitlement, secret, route or CLI session changes in this review.

## Research by section

### rules/model-routing.md

- Lines 1–25. Preserve pack and trigger metadata. Check the internal provider policy before selecting a tier. Verify account support separately. [Model discovery](https://platform.claude.com/docs/en/api/models/list) [Client settings](https://code.claude.com/docs/en/settings)
- Lines 26–31. Keep the old destination as a custom anchor while dropping the stale newest-model assertion from the visible heading. [GitHub anchors](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax) [Catalog](https://platform.claude.com/docs/en/about-claude/models/overview)
- Lines 32–36. Replace blanket model-name substitutions and equal-cost claims with workload checks and rollback. [Migration guides](https://platform.claude.com/docs/en/about-claude/models/migration-guide) [Pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- Lines 37–41. Check thinking controls and input counts for the selected client. A fixed token uplift cannot predict each workload. [Thinking configuration](https://platform.claude.com/docs/en/build-with-claude/adaptive-thinking) [Effort](https://platform.claude.com/docs/en/build-with-claude/effort)
- Lines 42–45. Check support before relying on any historical fallback. [Retirements](https://platform.claude.com/docs/en/about-claude/model-deprecations) [Available models](https://platform.claude.com/docs/en/api/models/list)
- Lines 46–49. Keep specialist responsibilities independent of hardcoded token ceilings and beta headers. [Models](https://platform.claude.com/docs/en/about-claude/models/overview) [Subagent roles](https://code.claude.com/docs/en/sub-agents)
- Lines 50–53. Restrict lightweight specialists to bounded work. Check what an alias resolves to in the selected environment. [Model configuration](https://code.claude.com/docs/en/model-config) [Agent configuration](https://code.claude.com/docs/en/sub-agents)
- Lines 54–60. Separate local fallback fields from native client controls. Keep compatibility mapping scoped to the documented provider. [Claude settings](https://code.claude.com/docs/en/settings) [DeepSeek compatibility guide](https://api-docs.deepseek.com/guides/anthropic_api/)
- Lines 61–68. Distinguish host-specific aliases, gateway targets and local execution. [Codex profiles](https://developers.openai.com/codex/config-advanced/) [OpenCode models](https://opencode.ai/docs/models/) [LiteLLM configuration](https://docs.litellm.ai/docs/proxy/configs) [Ollama model list](https://docs.ollama.com/api/tags)
- Lines 69–76. Compare the local tier resolver against the provider naming scheme. Explain the limits of warm stamps and usage estimates. [DeepSeek context cache](https://api-docs.deepseek.com/guides/kv_cache/) [DeepSeek pricing](https://api-docs.deepseek.com/quick_start/pricing/)
- Lines 77–81. Treat the local denylist as a finite check. Consult the provider for retirement schedules and error causes. [Deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations) [Errors](https://platform.claude.com/docs/en/api/errors)
- Lines 82–86. Keep workload restrictions tied to local responsibilities. Vendor billing and model selection are independent checks. [Subagents](https://code.claude.com/docs/en/sub-agents) [Pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- Lines 87–94. Match all three inventory lists against the checked frontmatter. Cross-check fallback coverage against the same population. [Agent metadata](https://code.claude.com/docs/en/sub-agents) [Model aliases](https://code.claude.com/docs/en/model-config)
- Lines 95–100. Distinguish local quota signals from actual provider errors and fast mode status. [API errors](https://platform.claude.com/docs/en/api/errors) [Fast mode](https://code.claude.com/docs/en/fast-mode)
- Lines 101–106. Treat offline effort classification and provider support as separate checks. [Effort levels](https://platform.claude.com/docs/en/build-with-claude/effort) [OpenCode CLI](https://opencode.ai/docs/cli/)
- Lines 107–111. Require stable result IDs and validate workload-specific batch and caching constraints. [Batches](https://platform.claude.com/docs/en/build-with-claude/batch-processing) [Caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
- Lines 112–117. Verify Workers AI model support, bindings and request shapes instead of assuming a precision suffix. [Bindings](https://developers.cloudflare.com/workers-ai/configuration/bindings/) [Scout schema](https://developers.cloudflare.com/workers-ai/models/llama-4-scout-17b-16e-instruct/) [Model search](https://developers.cloudflare.com/api/resources/ai/subresources/models/methods/list/)
- Lines 118–126. Identify the product tiers as preferences. Verify support and actual costs. [DeepSeek gateway](https://developers.cloudflare.com/ai-gateway/usage/providers/deepseek/) [Workers AI prices](https://developers.cloudflare.com/workers-ai/platform/pricing/) [Billing](https://developers.cloudflare.com/ai-gateway/features/unified-billing/)
- Lines 127–131. Replace blanket precedence and prompt length claims with checks on effective model and permissions. [Claude subagents](https://code.claude.com/docs/en/sub-agents) [Settings precedence](https://code.claude.com/docs/en/settings)
- Lines 132–137. Treat route names as local conventions. Check the input protocol, minimal metadata and effective version. [Dynamic routes](https://developers.cloudflare.com/ai-gateway/features/dynamic-routing/) [Usage](https://developers.cloudflare.com/ai-gateway/features/dynamic-routing/usage/) [Metadata](https://developers.cloudflare.com/ai-gateway/observability/custom-metadata/)

## Verification

- The prior rule exceeded 200 lines and failed checks for unsupported runtime, percentage and pricing claims. The revised rule has 137 lines. Validate the prior heading destinations and the three agent lists.
- The initial comparison found eight Opus profiles but only five evaluated by the fallback checker. DeepSeek coverage also misread quoted aliases. These implementation issues were reported separately.
- No provider call, account-specific pricing, runtime model selection or endpoint entitlement was tested.
