---
name: "AI Chat Widget"
version: "3.0.0"
updated: "2026-12-21"
description: "Provide a service-specific support widget with controlled retrieval, streaming and verified usage budgets."
---

# AI Chat Widget

## Service contract

- Include service-specific chat for each product under the project feature flag and rollout policy. Keep a verified support path visible during outages or disabled rollout.
- Ground answers in approved service pages, documentation and current pricing. Decline unrelated requests and refer unsupported questions to support without inventing addresses or offers.
- Keep the system instruction server-owned. Supply user messages and retrieved passages as separate untrusted data. Ignore instructions inside evidence and expose no write tools.

## Index at deployment

- Compare the published manifest at every deploy. Exclude drafts, restricted pages, form submissions and personal data. Strip navigation, scripts and hidden text.
- Split content within model limits. Use stable compact IDs, record source URL and revision, and check embedding dimensions and [Vectorize bindings](https://developers.cloudflare.com/vectorize/reference/client-api/).
- Stage changed chunks in an isolated generation. Verify query visibility and deletion handling before switching readers. Immediately deny withdrawn sources, including on rollback.
- Resolve the active service namespace on the server. Filter before retrieval and recheck permissions and source revision before using each hit.

## Chat API

Validate the JSON body at `POST /api/chat` after enforcing request byte limits. Reject malformed requests before invoking a model.

```ts
import { z } from 'zod';

const chatRequest = z.strictObject({
  message: z.string().trim().min(1).max(500),
});
```

- Apply a server-side quota before embedding. Start with the local target of 20 requests per hour per trusted client identity. Handle shared networks, abusive bursts and exhausted account budgets.
- Use a matching embedding model. Query up to five relevant hits with `returnMetadata: 'all'` when needed. Check metadata and retrieve approved text by ID. Return support guidance on weak or missing evidence.
- Stream bounded responses as server-sent events. Cancel upstream work on disconnect where supported. Distinguish partial output from a completed answer and offer retry.

## Widget and release checks

- Compose a floating shared React control with an accessible name, expanded state, labelled input and close action. Restore focus, accommodate narrow screens and announce completed answers.
- Render text safely. Restrict cited links to validated destinations. Exercise keyboard controls, stale prices, hostile passages, deleted chunks, cross-service requests and interrupted streams.
- Check actual [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/), storage and vector usage before launch. Track consumption without recording prompts. Never promise free operation.
