## Context

The shared package catalog in `rules/theme-tools-canonical-components.md` defines the names. The platform rules declare the matching concerns. Project manifests are data and should never be executed to detect capabilities.

## Decisions

- Match exact suffixes under the two supported scopes. A prefix alone only supplies the general platform concern.
- Retain the existing dependency and development dependency fields. A malformed field must not discard a valid sibling.
- Keep the shared site generation phrase and the existing routing budgets. See `clarify-trigger-routing` for the deliberate overlap.

## Verification

Exercise a real in-memory catalog with offline selection, plus package-only and unrelated controls. Check the [npm manifest fields](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/) and [scope syntax](https://docs.npmjs.com/cli/v11/using-npm/scope/).
