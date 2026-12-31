---
name: resend
description: "Use when maintaining an existing Resend email integration."
triggers: ["resend API", "working with Resend"]
version: 1.0.0
forged-from: openapi
api-title: Resend
api-version: 1.5.0
---

<!-- budget: ~1100 -->

# Resend

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- commands-collapsed -->

## Local client and operation index

- Use the [operation index](references/operations.md) to look up 83 methods by name, HTTP verb or path. The standalone command pages were retired.
- Read [client.ts](client.ts) for signatures and [types.ts](types.ts) for the snapshot models. These files are scaffolding for integration work.
- Recipient fields accept one address or an array of addresses. The send method takes SendEmailRequest and returns SendEmailResponse.
- Check the [official documentation](https://resend.com/docs/api-reference/introduction) for current service requirements before connecting a live application.

## Usage

- Keep tokens server-side. Use only trusted HTTPS bases. The client rejects redirects and omits ambient credentials.
- Scope the key to the sending domain. For retries, use a transport supporting [Idempotency-Key](https://resend.com/docs/dashboard/emails/idempotency-keys) and reuse the same key and payload for the same send.

```ts
import { ResendClient } from './resend/client.js';

const token = process.env.RESEND_API_TOKEN;
if (!token) throw new Error('Missing RESEND_API_TOKEN');
const client = new ResendClient(token);
```

## Maintenance

- Generate updates in a new directory with `node bin/forge-skill-from-openapi.mjs <spec-path> <new-directory> --name resend`.
- Compare the new signatures and paths with the snapshot before merging. Preserve local guidance and run `npm run test:forge` in the repository.

## Source

Generated 2026-06-18 by forge-skill-from-openapi.
Spec: https://api.resend.com

## Delivery

For material work, follow [the parallel delivery workflow](../../rules/parallel-multi-swarm-orchestration.md).

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
