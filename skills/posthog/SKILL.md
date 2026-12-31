---
name: posthog
description: "Use when configuring PostHog analytics, events or feature flags."
triggers: ["posthog API", "working with PostHog API"]
version: 1.0.0
forged-from: openapi
api-title: PostHog API
api-version: 1.0.0
---

<!-- budget: ~1100 -->

# PostHog API

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- commands-collapsed -->

## Local client and operation index

- Use the [operation index](references/operations.md) to look up 1715 methods by name, HTTP verb or path. The standalone command pages were retired.
- Read [client.ts](client.ts) for signatures and [types.ts](types.ts) for the snapshot models. These files are scaffolding for integration work.
- Pass the correct regional base URL explicitly. Public ingestion and private application endpoints use different hosts.
- Check the [official documentation](https://posthog.com/docs/api) for current service requirements before connecting a live application.

## Usage

- Keep tokens server-side. Use only trusted HTTPS bases. The client rejects redirects and omits ambient credentials.
- Use a scoped personal key for [private endpoints](https://posthog.com/docs/api). Match the workspace region. Public capture uses a separate ingestion host and project token.

```ts
import { PosthogClient } from './posthog/client.js';

const token = process.env.POSTHOG_API_TOKEN;
if (!token) throw new Error('Missing POSTHOG_API_TOKEN');
const base = process.env.POSTHOG_BASE_URL;
if (base !== 'https://us.posthog.com' && base !== 'https://eu.posthog.com') {
  throw new Error('Configure a trusted PostHog Cloud API origin');
}
const client = new PosthogClient(token, base);
```

## Maintenance

- Generate updates in a new directory with `node bin/forge-skill-from-openapi.mjs <spec-path> <new-directory> --name posthog`.
- Compare the new signatures and paths with the snapshot before merging. Preserve local guidance and run `npm run test:forge` in the repository.

## Source

Generated 2026-06-18 by forge-skill-from-openapi.
Spec: unknown

## Delivery

For material work, follow [the parallel delivery workflow](../../rules/parallel-multi-swarm-orchestration.md).

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
