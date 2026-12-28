# Verify page sets by route and locale

## Why

The rebuild gate pools English and translated pages when computing floors.
A Spanish-only surplus can hide a missing English page, and a translated substitute can hide a missing retained page.
The gate also ignores route plans and counts unrelated XML locations.

## What Changes

- Apply the existing organization minimum to distinct English routes and require concrete counterparts in every configured locale.
- Read optional canonical and jewel paths already produced by the research pipeline. Preserve numeric floors when plans are absent.
- Distinguish invalid input, deployment evidence failures and confirmed stale routes with offline regression fixtures.

## Impact

High priority for the site-generation validator. Reuse bundled saxes and Node APIs.
Keep existing report keys and CLI exit classes. No site deployment or account access is required.
