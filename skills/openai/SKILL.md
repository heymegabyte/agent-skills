---
name: openai
description: "Use when integrating OpenAI APIs or model capabilities."
triggers: ["openai API", "working with OpenAI API"]
version: 1.0.0
forged-from: openapi
api-title: OpenAI API
api-version: 2.3.0
---

<!-- budget: ~1100 -->

# OpenAI API

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- commands-collapsed -->

## Local client and operation index

- Use the [operation index](references/operations.md) to look up 242 methods by name, HTTP verb or path. The standalone command pages were retired.
- Read [client.ts](client.ts) for signatures and [types.ts](types.ts) for the snapshot models. These files are scaffolding for integration work.
- Pass a Blob or FormData for file uploads. Speech and file downloads return ArrayBuffer. Use a streaming client for event streams.
- Check the [official documentation](https://platform.openai.com/docs/api-reference/introduction) for current service requirements before connecting a live application.

## Usage

- Keep tokens server-side. Use only trusted HTTPS bases. The client rejects redirects and omits ambient credentials.
- Supply a server-side project key. Use the [official SDK](https://github.com/openai/openai-node) for streaming and check the current model and endpoint before dispatch.

```ts
import { OpenaiClient } from './openai/client.js';

const token = process.env.OPENAI_API_TOKEN;
if (!token) throw new Error('Missing OPENAI_API_TOKEN');
const client = new OpenaiClient(token);
```

## Maintenance

- Generate updates in a new directory with `node bin/forge-skill-from-openapi.mjs <spec-path> <new-directory> --name openai`.
- Compare the new signatures and paths with the snapshot before merging. Preserve local guidance and run `npm run test:forge` in the repository.

## Source

Generated 2026-06-18 by forge-skill-from-openapi.
Spec: https://api.openai.com/v1

## Delivery

For material work, follow [the parallel delivery workflow](../../rules/parallel-multi-swarm-orchestration.md).

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
