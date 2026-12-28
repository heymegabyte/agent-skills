# Reconcile LiteLLM machine-client policy

## Why

Cloudflare Security Events attributed HTTP 403 responses from some machine client profiles to Browser Integrity Check. The approved curl and isolated OpenCode profiles have succeeded on the unchanged route. The governed workflow also observes provider throttling and uses its approved fallback.

## What Changes

Have the gateway owner verify the intended authentication and allowed client boundary for the LiteLLM API. Keep this investigation separate from the published orchestration runtime. Apply an edge change only if the owner confirms the affected clients are supported and provides a bounded rollback path.

## Priority and dependencies

High priority for gateway reliability. Requires the gateway owner's scope and access to current Cloudflare and LiteLLM evidence.

## Acceptance

Record credentialed discovery and inference, rejection of unauthenticated requests, and any affected supported client behavior with correlated evidence. Preserve the API authentication boundary.
