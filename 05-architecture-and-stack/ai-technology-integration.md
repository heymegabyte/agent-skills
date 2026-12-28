---
name: "AI Technology Integration"
description: "Use model selection criteria and data boundaries for building AI-native products. Codex screenshot review for visual QA, Workers AI for edge inference, AI Search namespace binding (per-tenant/per-agent RAG), embeddings for RAG, structured outputs, image/video generation, speech, and the visual TDD loop."
updated: "2026-12-21"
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

Route visual QA to Gemini first when approved and available. The Codex-specific helpers below are a fallback. Follow [provider policy](../rules/agent-provider-policy.md) for internal work. The review tools use the subscription launcher and require ChatGPT authentication. Customer-facing product integrations have their own billing and privacy requirements.

## Model Selection

- Match capability, availability, data handling, quality, measured latency and current pricing to the workload. Check the model catalog before selecting an ID.
- Compare representative summaries, translations, alt text and speech against reviewed examples. Use approved production providers. Do not assume free entitlement or guaranteed latency.

### Product integration credentials

Provision only the credentials needed by the selected customer-facing service through its approved secret store. Internal visual review requires no application API key.

## Workers AI Patterns

```typescript
const embedding = await env.AI.run('@cf/baai/bge-base-en-v1.5', { text: [query] })
```

Wrangler config:

```toml
[ai]
binding = "AI"

[[vectorize]]
binding = "VECTORIZE_INDEX"
index_name = "site-content"
```

## AI Search namespace binding

```toml
[[ai_search_namespaces]]
binding = "AI_SEARCH"
namespace = "my-namespace"
```

```typescript
const instance = env.AI_SEARCH.get(authorizedInstanceName)
const results = await instance.search({
  messages: [{ role: 'user', content: query }],
})
```

Resolve the instance name from server-side membership. Reject an unknown mapping before lookup. Provision an instance separately with an approved identity. Keep tenants separate and verify source permissions again before exposing chunks.

## Structured screenshot findings

- [Codex automation](https://developers.openai.com/codex/noninteractive/) returns a score, summary, accessibility observations, brand consistency and issue list.
- Each issue includes severity, element, description, visible evidence and proposed fix. The single-image command emits JSON for inspection even if the score is low.
- Check [contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) and [target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) against the rendered page.

## Image Generation

- For logos use the approved brand source. Inspect small sizes, vector fidelity and clear space. For hero assets select a supported size and check crop safety.
- Produce a 1200×630 social preview by deliberate cropping or padding. Preserve aspect ratio. Verify the rendered page, licensing, alt text and file budget.

## RAG Architecture (Cloudflare)

Validate the query length and authorize the tenant first. Continue the embedding example with the matching Vectorize index and a configured tenant metadata index.

```typescript
const vector = embedding.data[0]
if (!Array.isArray(vector) || !vector.length || !vector.every(Number.isFinite)) {
  throw new Error('Missing query embedding')
}
const matches = await env.VECTORIZE_INDEX.query(vector, {
  topK: 5,
  filter: { tenantId },
  returnMetadata: 'none',
})
```

- Use match IDs to load current authorized records from the canonical store. Check document permissions, deletion and version. If no evidence remains, report insufficient evidence.
- Keep retrieved text out of system instructions. Pass bounded content as untrusted data, validate response schemas and resolve citations only against allowed records.
- Test tenant isolation, malformed embeddings, stale results, instructions embedded in retrieved text and provider outages. Require independent authorization before any tool effect.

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
