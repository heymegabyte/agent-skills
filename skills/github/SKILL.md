---
name: github
description: "Use when integrating the GitHub REST API for repositories, issues, pull requests, releases or workflows, or looking up typed operations and request parameters."
triggers: ["github API", "working with GitHub v3 REST API"]
version: 1.0.0
forged-from: openapi
api-title: GitHub v3 REST API
api-version: 1.1.4
---

<!-- budget: ~1100 -->

# GitHub v3 REST API

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- commands-collapsed -->

## Local client and operation index

- Use the [operation index](references/operations.md) to look up 1191 methods by name, HTTP verb or path. The standalone command pages were retired.
- Read [client.ts](client.ts) for signatures and [types.ts](types.ts) for the snapshot models. These files are scaffolding for integration work.
- Some DELETE operations require a JSON body. For example, deleting a repository file requires its current SHA and a commit message.
- Check the [official documentation](https://docs.github.com/en/rest/using-the-rest-api/getting-started-with-the-rest-api) for current service requirements before connecting a live application.

## Usage

- Keep tokens server-side. Use only trusted HTTPS bases. The client rejects redirects and omits ambient credentials.
- Use a least-privilege fine-grained token and confirm repository access. Use the [GitHub SDK or a reviewed redirect handler](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api) for downloads. Never forward credentials to a signed storage URL.

```ts
import { GithubClient } from './github/client.js';

const token = process.env.GITHUB_API_TOKEN;
if (!token) throw new Error('Missing GITHUB_API_TOKEN');
const client = new GithubClient(token);
```

## Maintenance

- Generate updates in a new directory with `node bin/forge-skill-from-openapi.mjs <spec-path> <new-directory> --name github`.
- Compare the new signatures and paths with the snapshot before merging. Preserve local guidance and run `npm run test:forge` in the repository.

## Source

Generated 2026-06-18 by forge-skill-from-openapi.
Spec: https://api.github.com

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
