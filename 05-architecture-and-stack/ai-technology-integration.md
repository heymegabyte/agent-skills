---
name: "AI Technology Integration"
description: "Latest AI APIs, models, and techniques for building AI-native products. Codex screenshot review for visual QA, Workers AI for edge inference, AI Search namespace binding (per-tenant/per-agent RAG), embeddings for RAG, structured outputs, image/video generation, speech, and the visual TDD loop."
updated: "2026-12-14"
allowed-tools: "Bash, Read, Write, Edit, mcp__playwright__*"
---

# AI Technology Integration

## Visual review after deployment

- Run Playwright journeys, keyboard checks and axe on the target release. Inspect focus changes and measure contrast and target sizes separately.
- Install the project’s Playwright CLI and Chromium. Use Python 3 and a signed-in Codex CLI with image support. Only submit approved, non-sensitive screenshots.
- Run `~/.agentskills/scripts/visual-tdd-loop.sh https://example.com 2` to capture six viewports from 375×667 to 1920×1080.
- Review the PNG and JSON files in the private temporary directory printed for each round. Remove the directory after archiving approved evidence.
- Require six valid reviews, each scoring at least 9/10 with no issues or failed checks. Unknown checks need separate verification.
- Fix and redeploy independently before confirming a retry. The command allows up to three rounds and exits on the first failed round in noninteractive use.
- For one screenshot, run `~/.agentskills/scripts/gpt4o-vision-analyze.sh screenshot.png`. The legacy filename accepts optional focus text and a low or high detail preference.

## Global AI Provider Policy

Follow [provider policy](../rules/agent-provider-policy.md) for internal work. The review tools use the subscription launcher and require ChatGPT authentication. Customer-facing product integrations have their own billing and privacy requirements.

## Model Selection

| Task | Model | Cost | Latency |
|------|-------|------|---------|
| Screenshot review | Codex CLI with image input | Subscription limits apply | Varies |
| Code gen | Claude Opus 4.6 | Included | - |
| Logo | Ideogram v3 | ~$0.03 | 5-10s |
| Hero/scene image | gpt-image-2 | ~$0.04 | 10-20s |
| Hero video (4s) | Sora | ~$0.10 | 30-60s |
| Alt text | Workers AI (llama-3.2-11b-vision) | Free | <1s |
| Embeddings | Workers AI (bge-base-en-v1.5) | Free | <100ms |
| Translation | Workers AI (m2m100-1.2b) | Free | <1s |
| Summaries | Workers AI (llama-3.1-8b) | Free | <1s |
| Speech-to-text | Deepgram Nova-2 | $0.0043/min | Real-time |
| Web search | Firecrawl (self-hosted) | Free | 1-3s |

### Product integration credentials

Provision only the credentials needed by the selected customer-facing service through its approved secret store. Internal visual review requires no application API key.

## Workers AI Patterns

```typescript
// Text: await env.AI.run('@cf/meta/llama-3.1-8b-instruct', { messages: [...] });
// Vision: await env.AI.run('@cf/meta/llama-3.2-11b-vision-instruct', { image: bytes, prompt: '...' });
// Embeddings: await env.AI.run('@cf/baai/bge-base-en-v1.5', { text: [...] });
// Translation: await env.AI.run('@cf/meta/m2m100-1.2b', { text, source_lang, target_lang });
// New models (Apr 2026): GLM, Qwen, EmbeddingGemma (no provider keys), Kimi K2.5 (large agent model), real-time voice
```

Wrangler config:

```toml
[ai]
binding = "AI"

[[vectorize]]
binding = "VECTORIZE_INDEX"
index_name = "site-content"
```

## AI Search Namespace Binding (Apr 16, 2026)

```toml
# wrangler.toml — replaces env.AI.autorag()
[[ai_search_namespaces]]
binding = "AI_SEARCH"
namespace_id = "namespace-id-here"
```

```typescript
// Query AI Search
const results = await env.AI_SEARCH.search(query, { topK: 5 });
// Runtime instance CRUD — per-agent, per-customer, or per-language
const instance = await env.AI_SEARCH.createInstance({ name: 'tenant-123' });
// Cross-instance ranked search via instance ID array
const merged = await env.AI_SEARCH.search(query, { instances: ['tenant-a', 'tenant-b'] });
```

- Built-in storage + vector index on new instances
- Use for: per-tenant RAG, per-agent knowledge bases, multi-language search

## Structured screenshot findings

- [Codex automation](https://developers.openai.com/codex/noninteractive/) returns a score, summary, accessibility observations, brand consistency and issue list.
- Each issue includes severity, element, description, visible evidence and proposed fix. The single-image command emits JSON for inspection even if the score is low.
- Check [contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) against the rendered page.

## Image Generation

- **Logo (Ideogram)** — `"Minimalist logo for [BRAND], cyan (#00E5FF) on black (#060610), clean geometric, no text, vector style"` — V_3, 1:1, DESIGN style
- **Hero (GPT Image)** — `"Dark atmospheric hero, abstract geometric, cyan light on deep black, premium tech, 21:9"` — gpt-image-2, 1536x1024, high
- **OG (1200x630)** — Generate 1536x1024 then resize with CF Image Resizing
- **Critique Loop** — Generate the asset, render it in context and inspect the screenshot. Revise the prompt when the review identifies visible defects.

## RAG Architecture (Cloudflare)

```typescript
// 1. Embed query
const queryEmbed = await env.AI.run('@cf/baai/bge-base-en-v1.5', { text: [query] });
// 2. Search Vectorize
const results = await env.VECTORIZE_INDEX.query(queryEmbed.data[0].values, { topK: 5, filter: { tenantId } });
// 3. Build context from chunks
const context = results.matches.map(m => m.metadata.text).join('\n\n');
// 4. Generate with context
await env.AI.run('@cf/meta/llama-3.1-8b-instruct', { messages: [{ role: 'system', content: `Answer from:\n${context}` }, { role: 'user', content: query }] });
```

## AI Integration Points

- 07 Quality (visual TDD)
- 08 Deploy (post-deploy vision)
- 09 Brand (copy/tone)
- 10 Design (critique)
- 12 Media (gen + critique)
- 14 Idea Engine (research)
- 07/accessibility-gate (alt text)
- 09/seo-and-keywords (keywords/meta)
- 06/site-search (RAG)
- 06/internationalization (translation)
- 06/ai-chat-widget (RAG bot)

## Ownership

- **Owns** — AI model selection, Visual TDD loop, image/video generation, Workers AI patterns, RAG architecture, structured outputs, cost optimization
- **Never owns** — deployment (→08), testing framework (→07), media pipeline (→12), brand strategy (→09)
