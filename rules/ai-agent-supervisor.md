---
last_reviewed: 2026-12-21
superseded_by: null
name: "ai-agent-supervisor"
priority: 3
pack: "ai"
triggers:
  - "agent supervisor"
  - "validate model output"
  - "guard AI tool calls"
paths:
  - "concern:ai-features"
---

# AI + Agent Supervisor

Treat model output as untrusted input. Validate it at each boundary and preserve a usable path when inference is unavailable.

## Framing

- Apply `ai-permanence` where AI improves a user outcome. Specify what success means and how to measure it.
- Separate a model's proposed action from authorization. Recheck actor, tenant, resource and operation in the server handler before execution.
- For a refusal, respect the restriction. Offer a permitted alternative without rerouting the same prohibited action.

## When this fires

- Any feature whose value depends on a model output (generation, classification, summarization, assist, search)

## Tooling + when to use

- **Vercel AI SDK** — streaming, structured outputs, tool calling, provider abstraction with the approved React stack
- **Assistant interfaces** — compose approved `@theme.tools/ui` controls for the relevant journey
- **Ollama** / **vLLM** — local / self-hosted inference (prefer where practical)
- **transformers.js** — browser/JS-native ML where practical
- **LangChain.js** / **LlamaIndex.js** — ONLY where they reduce complexity (not by default)
- **Cloudflare AI Gateway Dynamic Routes** — product-runtime provider/model policy behind `AiPort`
- **Cloudflare AI Search** — managed retrieval for durable unstructured project/skill/research knowledge per `[[ai-search-knowledge-fabric]]`
- **Vectorize** — lower-level vector primitive when direct vector/index control is required
- **Code Mode + MCP Portal** — progressive discovery/composition for large tool catalogs per `[[cloudflare-agent-fabric]]`
- **@cloudflare/computer** — lightweight hosted agent filesystem/shell/Git workspace where appropriate; heavy execution uses the approved external runner fleet

## Rules

- **Validate every AI output with Zod** under `contract-first-ai`. Never execute partial streamed arguments. Reject invalid final payloads before side effects.
- **Every AI feature has a deterministic fallback** — on timeout or outage use a manual path or an explicit unavailable state. Reuse cached output only after scope and freshness checks.
- **Every AI action is logged + traced** — `ai_trace_id` flows to `observability-ops-supervisor`; prompt template version + Dynamic Route name/version + model config logged safely (no secrets). Long-running Worker surfaces are Tail-Worker-friendly.
- **Prefer local/self-hostable** AI where practical (Ollama/vLLM/transformers.js) per cost + privacy
- **Tenant-scoped + permission-aware + flag-gated** — every AI feature behind a server flag + killswitch + budget/timeout/truncation per `feature-flags`
- **Evals** cover normal, malformed, interrupted, refused and cross-tenant requests. Assert that failed attempts cause no unauthorized writes.
