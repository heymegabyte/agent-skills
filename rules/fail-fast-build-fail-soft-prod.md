---
last_reviewed: 2026-12-21
superseded_by: null
name: "fail-fast-build-fail-soft-prod"
priority: 2
pack: "core"
triggers:
  - "zod.parse"
  - "safeParse"
  - "throw"
  - "error handling"
  - "graceful degradation"
  - "500"
  - "try catch"
  - "fallback"
  - "retry"
paths:
  - "src/worker/**"
  - "workers/**"
  - "apps/*/src/**"
  - "scripts/**"
  - "*.test.ts"
  - "*.spec.ts"
---

# Fail Fast in Build, Fail Soft in Prod

Stop invalid builds. Use graceful fallbacks in production for independent features while rejecting unsafe requests. See `reference/fail-fast-build-fail-soft-prod.md` for examples.

## Build and test

- Validate required configuration, schema invariants and migration preconditions before mutation. Stop on failure and return a nonzero status from the CLI.
- Use [Zod](https://zod.dev/basics) parsing with a handled exception or explicitly check the result of safe parsing. Include invalid fixtures and verify the failure path.
- Close resources and flush diagnostics before exit. Avoid logging credentials, personal data or raw validation inputs.

## Required request paths

- Reject malformed input with 400, unsupported media with 415 and oversized bodies with 413. Return safe error codes and validate successful upstream results too.
- For bearer authentication, respond with 401 and a challenge for missing or invalid credentials. Use 403 for denied access. If verification is unavailable, stop protected processing and signal the outage.
- Use 503 for temporary service unavailability and 500 for unexpected internal failures. Report a sanitized diagnostic with a correlation ID. Avoid converting a failed write into a successful response.
- When work continues after the response, follow [[sync-ui-async-backing]]. A lost acknowledgement requires reconciliation before replay.

## Optional dependencies

- Establish identity and permissions before fetching private data. Run authorized independent reads with timeouts. Show an unavailable panel if a nonessential read fails.
- Serve stale values only for approved data classes with validated scope, shape and maximum age. Keep a fresh result if a cache write fails.
- Expose degraded state explicitly, for example through a response field or `X-Degraded` header. Measure fallback rates and alert on persistent failures.

## Verification

- Exercise malformed data, denied access, identity outages, cache failures and successful recovery. Verify that protected handlers never run after a denial.
- Run `node bin/validate-fail-mode.mjs --ci --root=/path/to/project` from the checkout as a syntax review. A skipped scan provides no coverage. Inspect findings and test behavior before editing.
