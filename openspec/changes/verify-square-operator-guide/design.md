## Context

The source binds requests to Square production and reads one bearer token from its process. The tool inventory includes payment operations.

## Decisions

- Direct readers to the generated guide and pruning policy for names.
- Explain the separate [Square environments](https://developer.squareup.com/docs/build-basics/access-tokens) and the scope required for [ListLocations](https://developer.squareup.com/reference/square/locations-api/list-locations).
- Use offline verification and retain both variants for regression tests.

## Verification

Check the build, inventory, registration example and request behavior using local fixtures. Verify expected errors without contacting a seller.
