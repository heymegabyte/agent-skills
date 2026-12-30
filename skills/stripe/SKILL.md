---
name: stripe
description: "Use when onboarding independent LLCs to Stripe, checking the account switcher for duplicates, selecting the account country or integrating Stripe REST API operations."
triggers: ["stripe API", "working with Stripe API", "new Stripe account", "LLC onboarding", "Stripe account switcher"]
version: 1.0.1
forged-from: openapi
api-title: Stripe API
api-version: 2026-05-27.dahlia
---

<!-- budget: ~1500 -->

# Stripe API

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- commands-collapsed -->

## New Stripe accounts for independent LLCs

1. For each new account, automatically select **United States (US)** without asking again. Honor an explicit country override for that account. Resolve conflicting evidence before submitting. Leave existing accounts unchanged. The default supplies no evidence of incorporation, address, residence or tax status.
2. Before creating anything, inspect the authorized Stripe organization and account switcher, including unfinished setup and sandbox entries. Match the intended LLC against the legal business name, domain, account ID and mode. A display name alone cannot establish ownership. Reuse a verified match. Reconcile ambiguous matches and pending attempts first.
3. For an authorized new LLC account, serialize setup per entity. Choose a **separate account** without sharing data across LLCs. Never copy another business's profile, customers, bank details or credentials. Use the confirmed name and domain for their corresponding fields and the country above. Submit at most one create after rechecking the target and confirming absence.
4. Refresh the switcher and reopen the account. Verify the account ID, organization, name, domain, country, mode and setup status where available. Record only nonsecret evidence and flag unverified fields. Distinguish account creation from live activation. After a timeout or ambiguous result, reconcile pending requests and delayed readbacks. An empty first read is inconclusive. Never assume failure and never retry until the earlier attempt is confirmed unsuccessful and no account exists.
5. Stop at missing legal or financial facts, identity checks, attestations, terms acceptance or new permissions. Do not infer tax IDs, ownership, addresses, representatives or banking details. This onboarding instruction excludes payments, payouts, paid Stripe Atlas formation and other purchases. Keep secrets and personal information out of reports.

## Local client and operation index

- Use the [operation index](references/operations.md) to look up 587 methods by name, HTTP verb or path. The standalone command pages were retired.
- Read [client.ts](client.ts) for signatures and [types.ts](types.ts) for the snapshot models. These files are scaffolding for integration work.
- These operations target Stripe v1. Reads and deletes use query parameters. Writes use indexed form fields. Verify the API version before use.
- Check the [official documentation](https://docs.stripe.com/api) for current service requirements before connecting a live application.

## Usage

- Keep tokens server-side. Use only trusted HTTPS bases. The client rejects redirects and omits ambient credentials.
- Start with a restricted test secret. Use a transport supporting [idempotency keys](https://docs.stripe.com/api/idempotent_requests) for retried writes. Keep the same parameters and key across attempts.

```ts
import { StripeClient } from './stripe/client.js';

const token = process.env.STRIPE_API_TOKEN;
if (!token) throw new Error('Missing STRIPE_API_TOKEN');
const client = new StripeClient(token);
```

## Maintenance

- Generate updates in a new directory with `node bin/forge-skill-from-openapi.mjs <spec-path> <new-directory> --name stripe`.
- Compare the new signatures and paths with the snapshot before merging. Preserve local guidance and run `npm run test:forge` in the repository.

## Source

Generated 2026-06-18 by forge-skill-from-openapi.
Spec: https://api.stripe.com/

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
