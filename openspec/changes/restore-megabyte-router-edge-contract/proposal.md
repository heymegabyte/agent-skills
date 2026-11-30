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
