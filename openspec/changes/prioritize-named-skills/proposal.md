# Prioritize named skills and scope optional embeddings

## Why

A phrase match can consume the budget before a named skill. Sorting explicit references by identifier also loses request order. The optional embedding client can use a hardcoded account, reads a global key as a bearer token and accepts failed helper output.

## What Changes

- Preserve user order for named selections after mandatory and reserved groups. Keep dependencies atomic and report budget omissions.
- Require an explicit account and scoped token for Workers AI. Reject helper errors, malformed configuration and unsuccessful response envelopes. Preserve offline ranking.

## Impact

Embedding callers must supply CLOUDFLARE_ACCOUNT_ID or CF_ACCOUNT_ID and CLOUDFLARE_API_TOKEN or CF_API_TOKEN. The local get-secret helper can supply the canonical names. No account is selected implicitly. Rebuilding embeddings is an explicit operation.
