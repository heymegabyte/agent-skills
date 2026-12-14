## Why

The fleet audit finds no executable read fixtures for either variant of Bitwarden, PostHog or Stripe. A synthetic 404 returned a successful Stripe hardened subscription result.

## What Changes

- Add discovery, parameter serialization and failure checks for six local handlers. Exercise real request construction and mock all responses.
- Treat test coverage as proof of local behavior only. Keep live API and credential handling outside this change.

## Impact

The existing recording server and shared golden test runner execute these suites. Hardened Stripe errors depend on the HTTP result correction.
