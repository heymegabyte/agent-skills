---
last_reviewed: 2026-10-04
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

Select the correct model tier by task complexity and cost — Claude tiers plus approved alternates; never use a deep-reasoning model for tasks a fast one can handle.

> **Internal agent-orchestration provider policy → [[agent-provider-policy]] (canonical SSOT).**
> Internal dev / research / agent work uses SUBSCRIPTION CLIs (`claude` / `codex`) +
> DeepSeek-via-OpenCode — NEVER `OPENAI_API_KEY` / `ANTHROPIC_API_KEY`. The tiers below pick
> which _model_ runs a phase; the SSOT governs which _auth rail_ is allowed for internal work
> vs. preserved product runtime. Launch internal CLIs via `bin/with-subscription-cli.sh`.

## Fable 5 (`claude-fable-5`) — frontier (newest, runtime-confirmed)

- Newest Claude tier per the runtime env; sits above Opus 4.8 for the hardest reasoning Opus can't close.
- Context / pricing / effort params NOT pinned here — verify at `docs.anthropic.com/en/docs/about-claude/models/overview` before routing production or batch work to it (cost unknown).
- Default routing stays Opus 4.8 / Sonnet 4.6 / Haiku 4.5. Web claims that "Opus 5 / Sonnet 5" supersede the 4.x line are UNVERIFIED against the runtime (which reports Opus 4.8 + Fable 5 as current) — do NOT swap the 4.x IDs on that basis; a wrong model ID breaks every spawn.

## Opus 4.8 (`claude-opus-4-8`) — flagship

- **Use for** — same surfaces as Opus 4.7; zero-cost upgrade (same $5/$25 per MTok pricing).
- 1M context, 128K output. Adaptive thinking only.
- Source: Anthropic. (2026). _Models overview_. `docs.anthropic.com/en/docs/about-claude/models/overview`
- Migration: `rg "claude-opus-4-7" ~/.claude ~/.agentskills` → s/4-7/4-8/. Keep 4.7/4.6 as fallback chain per `opus-quota-fallback`.

## Opus 4.7 (`claude-opus-4-7`) — fallback

- **Use for** — architecture decisions, complex multi-file refactors, security review, planning, competitive analysis, visual QA, completeness verification, agentic orchestration.
- 1M context, 128K output.
- **Adaptive thinking is the ONLY mode** — manual `thinking.type:"enabled"` with `budget_tokens` returns 400.
- `thinking.display:"omitted"` is default — set `"summarized"` to surface reasoning.
- `xhigh` effort recommended (Opus-4.7-only; falls back to `high` elsewhere).
- New tokenizer produces ~35% more tokens per input vs 4.6 — factor into cost.

## Opus 4.6 (`claude-opus-4-6`)

- Stable fallback if 4.7 unavailable.
- 1M context, 128K output.
- `thinking.type:"enabled"` deprecated but still works; prefer `adaptive`.

## Sonnet 4.6 (`claude-sonnet-4-6`)

- **Use for** — standard implementation, feature building, debugging, testing, code simplification, deployment.
- 1M context, 64K output.
- `interleaved-thinking-2025-05-14` header still needed for manual interleaved mode.

## Haiku 4.5 (`claude-haiku-4-5`)

- **Use for** — formatting, linting review, changelog generation, content writing, simple code review, hook evaluation, cost estimation.
- 200K context, 64K output.
- Prefer evergreen alias `claude-haiku-4-5` over the dated `…-20251001` snapshot.

## Provider portability (Anthropic ↔ DeepSeek)

Config must reference model **tier aliases** (`opus` / `sonnet` / `haiku`), NEVER full provider-specific IDs (`claude-opus-4-8[1m]`, `deepseek-v4-flash`). Claude Code hardcodes the three aliases and resolves them per-provider:

- **Anthropic** — aliases map to the current Claude tier (`opus`→Opus 4.8, `sonnet`→Sonnet 4.6, `haiku`→Haiku 4.5).
- **DeepSeek** (`ANTHROPIC_BASE_URL=https://api.deepseek.com/anthropic`) — `ANTHROPIC_DEFAULT_{OPUS,SONNET,HAIKU}_MODEL` + `CLAUDE_CODE_SUBAGENT_MODEL` remap the aliases to DeepSeek IDs; the endpoint also prefix-maps `claude-opus*`→`deepseek-v4-pro`, `claude-{sonnet,haiku}*`→`deepseek-flash`.

Rules (enforce in agent frontmatter + settings):

- Agent **and slash-command** frontmatter `model:` / `fallback_model:` use **aliases only**. A full ID (`claude-opus-4-8[1m]`) is provider-locked — invalid on native Anthropic (the `[1m]` suffix) and a wrong ID 404s → breaks the spawn. (Eval/judge model pins that call a model client directly may use the evergreen `claude-haiku-4-5` form — portable via DeepSeek's `claude-*` prefix-map — never a dated `-20251001` snapshot.)
- Never hardcode a provider's model IDs in `settings.json` (the base, provider-agnostic layer — set `"model": "opus"`). Put provider specifics in `settings.local.json` (the DeepSeek override) or the shell env, so switching providers = swapping only that layer.
- Secrets via `apiKeyHelper` (→ `get-secret DEEPSEEK_API_KEY`), never a hardcoded `ANTHROPIC_AUTH_TOKEN`/`ANTHROPIC_API_KEY` on disk. **Gotcha:** `apiKeyHelper` has LOWER precedence than those two env vars — a hardcoded token silently disables the helper (it "isn't used"), so REMOVE the token for the helper to take effect. `apiKeyHelper` DOES work with a custom `ANTHROPIC_BASE_URL` (its output is sent as `Authorization: Bearer`, which is what DeepSeek's endpoint expects).
## DeepSeek rail — thinking mode needs the proxy

DeepSeek's Anthropic-compatible endpoint returns `HTTP 400` on turn 2 of every tool-calling task
when thinking is enabled: the endpoint requires the `thinking` block (with the `signature` it
issued) to be replayed on later requests, and Claude Code's Anthropic<->OpenAI conversion drops it.
The 400 message names `content[].thinking`, which hides that the real loss is the signature.

Claude Code sends `thinking: {"type":"adaptive"}` on this rail, not `{"type":"enabled"}`, so the
failure looks intermittent and does not reproduce with thinking off.

Run Claude Code on DeepSeek through `bin/deepseek-proxy.sh` (proxy: `bin/deepseek-proxy/proxy.mjs`,
zero-dependency, loopback only). It captures reasoning from the SSE stream and re-injects it. Do not
add a bespoke per-session workaround. See `bin/deepseek-proxy/README.md` for the mechanism, the
transport details that broke naive proxies (`accept-encoding: zstd`, upstream base path), and the
in-memory cache boundary.

- Current DeepSeek IDs (per DeepSeek's official Claude Code docs, Sep 2026): `deepseek-flash` / `deepseek-flash[1m]`. `deepseek-v4-flash` is undocumented ON THIS RAIL — prefer `deepseek-flash`. (The OpenCode/Zen rail below uses a DIFFERENT namespace where `deepseek-v4-*` IS canonical — never copy IDs across rails.)

## Tri-Harness DeepSeek & Ollama Offload (`claude` + `codex` + `opencode` via Claw Router `cr` & LiteLLM Gateway `https://llm.megabyte.space`)

Routine, high-volume, scheduled, and throughput-safe work runs across **all three CLI harnesses** (`claude`, `codex`, and `opencode`) backed by **DeepSeek** (`deepseek-v4-pro`, `deepseek-flash`, `deepseek-chat`, `deepseek-reasoner`) and **Local GPU Ollama** (`hybrid-coder`, `ollama-coder`, `workstation-ai`, `local-llm`, `qwen2.5-coder:14b`) through Claw Router (`cr`) and the LiteLLM Gateway (`https://llm.megabyte.space`):

1. **Claude Code (`claude` via Claw Router `cr`)**:
   - `cr @litellm` (`fleet-cli/claude-deepseek`): routes Claude Code through `https://llm.megabyte.space` (`model=deepseek-v4-pro`, `smallFastModel=deepseek-flash`).
   - `cr @ollama` (`fleet-cli/claude-ollama`): routes Claude Code through `https://llm.megabyte.space` (`model=hybrid-coder`, `smallFastModel=ollama-coder`, with automatic `deepseek-chat` fallback).
   - `cr @deepseek`: routes Claude Code through `https://api.deepseek.com/anthropic` (`model=deepseek-chat`).
2. **OpenAI Codex (`codex` via `~/.codex/{deepseek,deepseek-pro,flash,ollama}.config.toml`)**:
   - `codex exec -p deepseek` (`fleet-cli/codex-deepseek`): routes Codex through `https://llm.megabyte.space/v1` (`wire_api = "responses"`, `model = "deepseek-chat"`).
   - `codex exec -p ollama` (`fleet-cli/codex-ollama`): routes Codex through `https://llm.megabyte.space/v1` (`wire_api = "responses"`, `model = "hybrid-coder"`).
3. **OpenCode (`opencode` via `bin/opencode-deepseek.sh`)**:
   - `bin/opencode-deepseek.sh run --format json -m litellm/deepseek-v4-pro` (`fleet-cli/deepseek`): 4-key rotated DeepSeek V4 Pro reasoning.
   - `bin/opencode-deepseek.sh run --format json -m litellm/deepseek-flash` (`fleet-cli/deepseek-flash`): low-latency triage and summarization.
   - `bin/opencode-deepseek.sh run --format json -m litellm/hybrid-coder` (`fleet-cli/ollama` / `fleet-cli/hybrid-coder`): local GPU Ollama `qwen2.5-coder:14b` with automatic `deepseek-chat` fallback.

Reserve Frontier subscription CLIs (`fleet-cli/claude`, `fleet-cli/codex`, `fleet-cli/gemini`) strictly for authoring OpenSpec specifications (`proposal.md`, `design.md`, `tasks.md`, `specs/`), deep architecture, security review, and critical incident response. See [the fleet policy](../control-plane/FLEET.md) and `agent-provider-policy.md`.

## DeepSeek rail routing + cache pre-warming (issue #6)

Three cost controls live in `bin/` for the OpenCode → DeepSeek rail. They do not change any agent file: agents keep tier aliases, and one table maps tiers to DeepSeek IDs.

- **Agent-level routing** — `bin/deepseek-routing.sh agent-coverage` audits `agents/*.md` against the issue's target table and fails on drift; `resolve <agent>` prints the DeepSeek ID a tier alias resolves to. Target: `opus` → `deepseek-v4-pro` (architect, security-reviewer, completeness-checker); `sonnet`/`haiku` → `deepseek-flash` (test-writer, code-simplifier, changelog-generator, visual-qa, content-writer, plus every other non-judgment agent — 85% of agents). `visual-qa` moved Opus → Sonnet here: it is screenshot diffing, not judgment.
- **Cache pre-warming** — `bin/deepseek-routing.sh warm <model> <system-prompt-prefix>` sends one minimal `max_tokens` request for the prefix the session will actually send, then stamps the prefix hash with a TTL (`DEEPSEEK_WARM_TTL`, default 1800 s). A warm request only helps when it shares the next request's prefix, so warm the real system prompt — not a dummy string. `run -a <agent> …` warms lazily and then `exec`s `opencode run` with the agent's model.
- **Effort escalator** — `bin/effort-escalator.py classify "<task text>"` scores keywords into `low | medium | high | max` (architecture/refactor/security/auth/payment/debug/migration → `max`; rename/format/typo/changelog/docs-only → `low`; feature implementation → `high`; otherwise `medium`). `hook` reads a `PreToolUse`/prompt payload JSON on stdin. `run` passes the result as `opencode run --variant`.

Warm-cache savings depend on provider-side cache retention and are reported by `warm` as ESTIMATES from the token usage it observes (`prompt_cache_hit_tokens`), never as an invoice figure. `bin/deepseek-cost-model.py` computes the routing + cache savings over a fixed workload and writes the measurement to `docs/deepseek-cost.md`.

## Retired models (requests error)

- `claude-3-opus`
- `claude-3-haiku`
- `claude-sonnet-3-7`
- `claude-haiku-3-5`
- **Retired Apr 19 2026** — `claude-haiku-3`
- **Retired Jun 15 2026** — `claude-sonnet-4` (alias `claude-sonnet-4-0` → `…-20250514`), `claude-opus-4` (alias `claude-opus-4-0` → `…-20250514`)

## Never

- **Opus** — single-file edits, formatting, commit messages, simple bug fixes
- **Haiku** — architecture, security, complex logic, multi-file refactors

## Agent routing

Keep this list synchronized with `agents/*.md` frontmatter and aliases. Update the agent file to change its tier, then verify the list with `bash bin/check-agent-routing.sh`.

- **Opus** — architect, ceo, completeness-checker, computer-use-operator, incident-responder, meta-orchestrator, performance-profiler, security-reviewer (each has `model_fallback: claude-sonnet-4-6` + `effort_fallback: high` per `opus-quota-fallback`)
- **Sonnet** — a11y-auditor, accessibility-auditor, appsec, backend-engineer, browser-operator, content-writer, database-engineer, deploy-verifier, devsecops, finops, full-stack-engineer, fullstack-engineer, growth-strategist, hr, hr-director, information-architect, media-orchestrator, migration-agent, model-router, motion-choreographer, performance-engineer, product-manager, qa-verification, refactorer, release-manager, resource-broker, seo-auditor, sre, support-dispatcher, swarm-dispatcher, technical-writer, test-writer, theme-tools-designer, theme.tools-designer, ui-designer, ui-ux-designer, visual-qa
- **Haiku** — changelog-drafter, changelog-generator, code-simplifier, cost-estimator, dead-code-remover, dependency-auditor, formatter, renamer, summarizer, transcriber

## Quota-aware routing

- `/model claude-sonnet-4-6` session → Opus-pinned agents spawn as Sonnet via `model_fallback`.
- `~/.claude/.opus-disabled` flag OR `CLAUDE_OPUS_DISABLED=true` → same fallback.
- Opus API 429 on `rate_limit`/`quota_exceeded` → Monitor sets in-memory `OPUS_AVAILABLE=false` for 5 min.
- Fast Mode (`/fast`) auto-disables when `OPUS_AVAILABLE=false`.
- Sonnet fallback is ~5-10% quality drop — acceptable; never blocks work.
- Defer `supreme-polish` / `source-site-enhancement` § 9-agent fan-out / payment+auth security reviews until Opus restores.

## Effort parameter

- **`xhigh`** — architecture / security / planning on Opus 4.8 / 4.7
- **`max`** — same on 4.6
- **`high`** — implementation / testing
- **`medium`** — content writing
- **`low`** — formatting / changelog

## Batch API

- 50% discount.
- Extended-output via header `output-300k-2026-03-24` unlocks 300k output for Opus 4.8/4.7/4.6 + Sonnet 4.6.
- Pre-warm cache with `max_tokens:0` (not in batch / streaming / extended-thinking paths).

## Cloudflare Workers AI (`env.AI.run`)

- **Always reach for the FP8 variants** — full-precision aliases are deprecated on most accounts and return 400 at runtime.
- **Llama 3.3 70B (legacy)** → `@cf/meta/llama-3.3-70b-instruct-fp8-fast` (free; superseded by Llama 4 Scout as production default)
- **Llama 3.1 8B** → `@cf/meta/llama-3.1-8b-instruct-fp8`
- **Llama 4 Scout 17B (production default)** → `@cf/meta/llama-4-scout-17b-16e-instruct` ($0.27/$0.85 per MTok, multimodal, on free tier)
- **Never use** — `@cf/meta/llama-3.3-70b-instruct`, `@cf/meta/llama-3.1-8b-instruct`, `@cf/meta/llama-3.1-70b-instruct` (retired)
- Verify availability via REST: `GET /accounts/{id}/ai/models/search?search=<term>` before shipping a model name in code.
- Reference incident (2026-05-24, projectsites.dev): AI chat returned "service is unavailable" 100% — 18 files referenced retired aliases; patched to `…-fp8-fast` + `…-fp8` in one sed pass.

## Provider cost tiers (premium / mid-grade / instant)

Standing routing policy for APPLICATION LLM calls + agent build pipelines — a DIFFERENT axis from the Claude-altitude orchestration tiers (which picks which _Claude_ model runs a loop phase; this picks which _vendor_ serves an app/build call). Brian's directive 2026-06-17.

- **Premium — Anthropic (Claude) / OpenAI (ChatGPT).** ⚠️ **Axis split per [[agent-provider-policy]]:** for INTERNAL dev/research/agent orchestration, premium judgment runs on the SUBSCRIPTION CLIs (`claude`/`codex`), NEVER `ANTHROPIC_API_KEY`/`OPENAI_API_KEY`. For PRODUCT application LLM calls (customer features) Anthropic/OpenAI via the AI Gateway is preserved. Higher-order research, architecture + planning, security/payment/auth decisions, and ALL vision (DeepSeek has none). Reserve for judgment, not volume.
- **Mid-grade — DeepSeek** (`deepseek-chat`; `deepseek-reasoner` for higher-order). The DEFAULT for most generation/implementation/build work, AND the primary provider for headless **Claude Code build agents** via DeepSeek's Anthropic-compatible endpoint: `ANTHROPIC_BASE_URL=https://api.deepseek.com/anthropic` + `ANTHROPIC_AUTH_TOKEN=$DEEPSEEK_API_KEY` + `ANTHROPIC_MODEL=deepseek-chat` (internal/build agents fall back to **Workers-AI**, NOT an `ANTHROPIC_API_KEY` — that bills Anthropic for internal work, forbidden per [[agent-provider-policy]]; `BUILD_LLM_PROVIDER=anthropic` is product-runtime-only, never an internal default). API base `https://api.deepseek.com`; key `DEEPSEEK_API_KEY` is ALWAYS a `wrangler secret` / get-secret entry — never committed.
- **Instant — Cloudflare Workers AI** (`env.AI.run` `@cf/meta/llama-*`, free, edge). Pre-routing, classification, moderation, embeddings — sub-ms latency default for reflex-speed work.
- **End state:** collapse everything toward Workers AI as it catches up. Until then — premium for judgment, DeepSeek for volume, Workers AI for reflexes.
- Reference impl: projectsites.dev `external_llm.chooseProviderForTier(env, 'premium'|'standard'|'instant')` + `ai_gateway` deepseek slug + container `_deepseekKey`/`_anthropicBaseUrl` injection. Cloudflare AI Gateway supports a `deepseek` provider slug — route through it for caching/observability. **Unified Billing** (open beta 2025-11, extended to Workers AI 2026-08): one prepaid credits wallet across OpenAI/Anthropic/Workers-AI/20+ providers, 5% fee, opt-in ZDR, elevated Workers-AI rate limits — an alternative to per-provider keys; weigh against direct keys per `account-entitlements` spend order.

## Hierarchical orchestration

1. **Orchestrator** — Opus, `xhigh`
2. **Specialists** — Sonnet, `high`
3. **Grunts** — Haiku, `low`

Hierarchical compounds gains over flat fanout. Sub-agent prompts 100–300 words — beyond that you're cloning context, not specializing.

Spawned specialists for batch test/feature work run on the standing `CLAUDE_CODE_SUBAGENT_MODEL=claude-sonnet-4-6` default per `parallel-subagent-economy` — Opus orchestrates, Sonnet builds. Opus-pinned reviewers (architect/security/meta-orchestrator) override that default with an explicit `model: opus` on the spawn; the call-level model param takes precedence over the env default.

## Cloudflare AI Gateway Dynamic Routes (product runtime)

Applies to customer/product API traffic, not internal subscription-CLI orchestration.

Keep route intent aligned across `megabyte-space` and `projectsites-dev`:

- `dynamic/fast`
- `dynamic/standard`
- `dynamic/premium`
- `dynamic/vision`
- `dynamic/bulk`

The application sends routing metadata; the Dynamic Route owns provider/model choice, conditions, percentage rollout, rate/budget limits, per-model timeouts/retries and fallback edges.

Suggested metadata: `task_type`, `importance`, `tenant_or_project`, `budget_class`, `capability`.

Prefer a versioned route change over an application redeploy when only model policy changes. Log route name/version and routing reason with the AI trace.

Protocol constraint: Dynamic Routes currently accept OpenAI Chat Completions-shaped requests. Anthropic Messages-format traffic needs a compatible adapter/path instead.

Claude Code/Codex/OpenCode subscription-authenticated internal work remains governed by `[[agent-provider-policy]]`, not product API routing.

Reference: https://developers.cloudflare.com/ai-gateway/features/dynamic-routing/
