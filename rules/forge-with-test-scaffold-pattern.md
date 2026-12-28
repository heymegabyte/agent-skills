---
last_reviewed: 2026-06-29
superseded_by: null
name: "forge-with-test-scaffold-pattern"
priority: 2
pack: "testing"
triggers:
  - "forge"
  - "forge-*"
  - "scaffold"
  - "generate skill"
  - "emit test"
  - "test scaffold"
  - "forge command"
paths:
  - "commands/forge-*.md"
  - "e2e/**/*.spec.ts"
  - "tests/**/*.test.ts"
---

# Forge-with-Test-Scaffold Pattern

A generator that emits executable behavior must ship a meaningful regression check. Test documentation generators by validating their output.

## The core rule

Start with a consumer fixture that fails for the intended reason. Implement the generator change, regenerate in an isolated directory and rerun the same assertion.

## Mandatory test content

- Verify a valid input, malformed input, boundary cases and repeat execution. Assert exact output or observable behavior.
- Use local fixtures and fake credentials. Block unexpected network requests and clean up only test-owned files.
- Assert failure leaves existing files intact. Check path containment, generated syntax and test discovery.

## Examples per forge command

Run `node --test bin/forge-skill-from-openapi.test.mjs` for `bin/forge-skill-from-openapi.mjs`. Treat [other scenarios](../reference/forge-with-test-scaffold-pattern.md) as examples and verify installed commands before use.

## Anti-patterns

Reject permanently failing stubs, empty assertions, skipped required suites, production OAuth flows and tests that pass when generation fails.

## New forge commands — checklist before shipping

Record the fixture, initial failure, passing command, test count and cleanup. Run the generated consumer tests when applicable and register emitted Playwright journeys in `e2e/FEATURES.md`.

## Cross-links

See `[[verification-loop]]`, `[[e2e-testing]]` and `[[conditional-ci-gates]]`.
