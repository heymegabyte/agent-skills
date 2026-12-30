---
name: square
description: "Use when a project explicitly requests Square APIs for payments, customers, orders, inventory or catalog management, including Square version headers and typed client requests."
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

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
