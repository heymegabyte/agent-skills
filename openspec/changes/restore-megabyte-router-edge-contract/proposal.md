# Restore the Megabyte router edge contract

## Problem and evidence

The live apex router serves `/` and `/favicon.svg` correctly. The estate probe for `/api/health` returns HTTP 404. The probes for `/og.png` and `/apple-touch-icon.png` return SPA HTML. The existing public `/health` route returns JSON and `/icons/apple-touch-icon.png` returns PNG. The production router serves Workshop frontend assets from the pinned cloudflare-os fork. The separate home Worker has its own assets and no longer owns the apex route.

## Outcome and ownership

The router change owner aligns the existing health and static assets with the estate URL contract. Route changes go through the canonical router or a narrowly scoped deployment overlay. Verify source placement and intended asset branding with the owning project. Priority is medium because current site navigation works and standardized edge checks and social previews are affected.

## Acceptance

- `/api/health` returns the same health contract as `/health`, including the active Worker version.
- `/og.png` and `/apple-touch-icon.png` return their intended PNG artifacts without the SPA fallback.
- Preserve the established health and icon URLs and existing router authorization behavior.
- Verify exact response media types and deployed artifact bytes after a production cache purge.

## Isolated router candidate

The existing public health handler now accepts `/api/health` beside
`/health`. Both endpoints return the same version binding, JSON media type,
and no-store policy ahead of the existing auth gate. The two route tests
supply HTML navigation headers and verify that neither path redirects.
The existing router tests were aligned with the fork's real CF_VERSION
binding and worker-first exception for bundled assets. All 23 passed.

The frontend build copied both root PNG files byte for byte. The Apple
icon is the exact existing Workshop icon. The 1200×630 OG image is a PNG
conversion of the existing Megabyte social card. The separate unpublished
`router-edge.patch` is retained in the Workshop private artifact directory
with SHA-256 `0b2ed1e7c68076299f0063ecdae453c5a0e87e76f6ebf712929f84b5335964b0`.
The outer preflight now uses two frozen workspace installs and has reached
the Worker builds. That run started before the router edge patch, so it
does not qualify the combined release or the live edge.

The fork's config generator also exposed existing router drift.
The corrected canonical config preserves the catch-all worker-first
policy with its bundled asset exception, the existing Flagship
binding, and the SDK version binding. Regeneration passes
`pnpm configs:check` and yields the same parsed config as the
pinned JSON, with no change to the generated Workshop backend config.
Script typechecks and all 23 router tests passed. The supplemental
private `router-config.patch` has SHA-256
`3a06ecc02802efddecdca1829200773d73e69fabd1a8cf941f0544cf94443dba`.

The outer dry-run ultimately failed before Wrangler at the separate
[Workshop backend build gate](../restore-workshop-backend-release-build/proposal.md).
