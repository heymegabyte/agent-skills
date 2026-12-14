---
name: square
description: "Square API skill — auto-forged from OpenAPI 2.0. Use Square APIs to manage and run business including payment, customer, product, inventory, and employee management."
triggers: ["square API", "working with Square"]
version: 1.0.0
forged-from: openapi
api-title: Square
api-version: 2.0
---

# Square

<!-- commands-collapsed -->

## Local client and operation index

- Use the [operation index](references/operations.md) to look up 328 methods by name, HTTP verb or path. The standalone command pages were retired.
- Read [client.ts](client.ts) for signatures and [types.ts](types.ts) for the snapshot models. These files are scaffolding for integration work.
- Confirm the production or sandbox host and API version before use. Two missing snapshot schema definitions remain typed as unknown.
- Check the [official documentation](https://developer.squareup.com/docs/build-basics/general-considerations/using-rest-api) for current service requirements before connecting a live application.

## Usage

```ts
import { SquareClient } from './square/client.js';

const client = new SquareClient(process.env.SQUARE_API_TOKEN!);
```

## Maintenance

- Generate updates in a new directory with `node bin/forge-skill-from-openapi.mjs <spec-path> <new-directory> --name square`.
- Compare the new signatures and paths with the snapshot before merging. Preserve local guidance and run `npm run test:forge` in the repository.

## Source

Generated 2026-06-18 by forge-skill-from-openapi.
Spec: https://connect.squareup.com

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.
