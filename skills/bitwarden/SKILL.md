---
name: bitwarden
description: "Use when integrating the Bitwarden Public API for organization members, collections, groups, events or policies, or checking organization token exchange requirements."
triggers: ["bitwarden API", "working with Bitwarden Public API"]
version: 1.0.0
forged-from: openapi
api-title: Bitwarden Public API
api-version: 1.0.0
---

<!-- budget: ~1500 -->

# Bitwarden Public API

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- commands-collapsed -->

## Local client and operation index

- Use the [operation index](references/operations.md) to look up 28 methods by name, HTTP verb or path. The standalone command pages were retired.
- Read [client.ts](client.ts) for signatures and [types.ts](types.ts) for the snapshot models. These files are scaffolding for integration work.
- The public API manages organization resources. Five historical cipher operations in the snapshot are unavailable on the public API host.
- Check the [official documentation](https://bitwarden.com/help/public-api/) for current service requirements before connecting a live application.

## Auth with OAuth2 client credentials

- Obtain the [organization API key](https://bitwarden.com/help/organization-api-key/) from the organization admin console. Inject both values from a secret store.
- Pair the [identity and public API endpoints](https://bitwarden.com/help/public-api/) for the organization region. Self-hosted deployments require their own trusted endpoint pair.
- Keep tokens server-side. Use only trusted HTTPS bases. The client rejects redirects and omits ambient credentials.

### Exchange and construct the client

```ts
import { BitwardenClient } from './bitwarden/client.js';

const { BW_CLIENT_ID, BW_CLIENT_SECRET, BW_REGION } = process.env;
if (!BW_CLIENT_ID || !BW_CLIENT_SECRET) throw new Error('Missing organization credentials');
if (BW_REGION !== 'us' && BW_REGION !== 'eu') throw new Error('Set BW_REGION to us or eu');
const domain = BW_REGION === 'eu' ? 'bitwarden.eu' : 'bitwarden.com';
const response = await fetch('https://identity.' + domain + '/connect/token', {
  method: 'POST',
  credentials: 'omit',
  redirect: 'error',
  signal: AbortSignal.timeout(10000),
  body: new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: BW_CLIENT_ID,
    client_secret: BW_CLIENT_SECRET,
    scope: 'api.organization',
  }),
});
if (!response.ok) {
  await response.body?.cancel();
  throw new Error('Token exchange failed with HTTP ' + response.status);
}
const data: unknown = await response.json();
if (!data || typeof data !== 'object' ||
    !('access_token' in data) || typeof data.access_token !== 'string' || !data.access_token ||
    !('token_type' in data) || typeof data.token_type !== 'string' || data.token_type.toLowerCase() !== 'bearer' ||
    !('expires_in' in data) || typeof data.expires_in !== 'number' || !(data.expires_in > 0)) {
  throw new Error('Invalid token response');
}
const client = new BitwardenClient(data.access_token, 'https://api.' + domain + '/public');
```

### Expiry and failures

- Keep the bearer token in memory. Renew before the returned lifetime elapses by making a new exchange and constructing a fresh client.
- On a 401, check region and scope before retrying. Reconcile writes before replay. Never log credentials, the client instance or the response body.

## Maintenance

- Generate updates in a new directory with `node bin/forge-skill-from-openapi.mjs <spec-path> <new-directory> --name bitwarden`.
- Compare the new signatures and paths with the snapshot before merging. Preserve local guidance and run `npm run test:forge` in the repository.

## Source

Generated 2026-06-18 by forge-skill-from-openapi.
Spec: https://api.bitwarden.com/public

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.

## Shared product and host ownership

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.
