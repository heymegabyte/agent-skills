# Validate architecture conference records

## Why

The resolver checks exchange identities and deduplicates aggregate evidence and assumptions. The schema accepts repeated digests and blank text that cannot represent separate contributions.

## What Changes

- Require distinct exchange digests, aggregate evidence and unresolved assumptions.
- Share a nonblank string rule across the lead identifier and recorded text.
- Exercise the existing validator against a real resolution assembled from offline critiques.

## Impact

Strict readers will reject malformed historical records. Rebuild those records from the underlying exchanges to preserve digest integrity. Provider execution and the resolution format stay unchanged.
