# Limit offline behavior to approved pages

## Why

The kit cached all API responses and skipped waiting. The validator accepted fragment-only recovery links.

## What changes

The worker SHALL precache only the revisioned offline document and preserve HTTP errors. The validator SHALL require a working root link and reject automatic refresh.

## Impact

Check the distributed examples with synthetic local browser fixtures.
