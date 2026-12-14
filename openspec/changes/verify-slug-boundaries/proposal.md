# Preserve complete slug words and bounded suffixes

## Why

A limit of seven turns "one two three" into "one". The validator accepts 61 characters and adding a suffix to a full slug produces a route outside the documented limit. Custom separators also leak onto the ends of routes.

## What Changes

- Keep complete words at the length boundary, apply one unreserved punctuation separator consistently and guard numeric results after truncation.
- Enforce the documented validation limit and reserve suffix space before checking collisions.
- Verify Unicode marks, numeric prefixes, custom punctuation and collisions with offline tests.

## Impact

The shared template keeps its exports. Invalid lengths and unsupported separators now raise RangeError. Callers that store existing route identifiers should keep those identifiers when updating content.

## Distribution

The pack inventory omitted the standalone slug source. Include it in the package and require its presence during package verification so template users can copy it.
