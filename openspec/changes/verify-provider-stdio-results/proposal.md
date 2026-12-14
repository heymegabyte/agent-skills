# Confirm issue and page operations

## Why

The Sentry and Notion adapters accepted failed HTTP responses. The page adapter ignored the supplied parent on creation, overwrote colliding local pages and returned search identifiers that could not be read.

## What Changes

- Validate status and response structure and retain provider pagination.
- Require organization scope for Sentry issue operations and verify the identity and requested state.
- Separate local telemetry receipts and check-in previews from remote delivery.
- Make remote creation opt-in, preserve local files and retrieve page Markdown with its completeness indicators.

## Impact

The shared runner retains its tool names. Specify organization_slug or SENTRY_ORG for organization-scoped Sentry tools. Remote page creation requires an explicit destination and page parent.
