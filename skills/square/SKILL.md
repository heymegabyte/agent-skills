---
name: square
description: "Use when integrating explicitly requested Square payments."
triggers: ["square API", "working with Square"]
version: 1.0.0
forged-from: openapi
api-title: Square
api-version: 2.0
---

<!-- budget: ~1200 -->

# Square

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- commands-collapsed -->

## Local client and operation index

- Use the [operation index](references/operations.md) to look up 328 methods by name, HTTP verb or path. The standalone command pages were retired.
- Read [client.ts](client.ts) for signatures and [types.ts](types.ts) for the snapshot models. These files are scaffolding for integration work.
- The client sends `Square-Version: 2026-05-20`. Confirm the production or sandbox host before use.
- Supply required request bodies and location filters. Handle nullable properties explicitly.
- Narrow `AppFeeAllocation` and `CurrencyExchange` at use sites. The source references both without defining them.
- Check the [official documentation](https://developer.squareup.com/docs/build-basics/general-considerations/using-rest-api) for current service requirements before connecting a live application.

## Usage

- Keep tokens server-side. Use only trusted HTTPS bases. The client rejects redirects and omits ambient credentials.
- Pair [Sandbox credentials](https://developer.squareup.com/docs/devtools/sandbox/overview) with the Sandbox URL below. Production uses a separate token and the default host.

```ts
import { SquareClient } from './square/client.js';

const token = process.env.SQUARE_SANDBOX_TOKEN;
if (!token) throw new Error('Missing SQUARE_SANDBOX_TOKEN');
const client = new SquareClient(token, 'https://connect.squareupsandbox.com');
```

## Maintenance

- Generate updates in a new directory with `node bin/forge-skill-from-openapi.mjs <spec-path> <new-directory> --name square`.
- Compare the new signatures and paths with the snapshot before merging. Preserve local guidance and run `npm run test:forge` in the repository.

## Source

Download the [pinned Square OpenAPI document](https://raw.githubusercontent.com/square/connect-api-specification/164cc7466509d231e60cb335934c812e57dea4ec/api.json).
Run `node bin/verify-square-snapshot.mjs <api.json>` from the repository root.
The verifier checks the source digest, regenerates in a temporary directory and compares both output files.
Spec: https://connect.squareup.com

## Delivery

For material work, follow [the parallel delivery workflow](../../rules/parallel-multi-swarm-orchestration.md).

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
