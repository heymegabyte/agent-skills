## Why

The deprecation guidance uses invalid HTTP dates and filters recent traffic out before aggregating. The engineering rules also assume automatic rollback, unverified tools and shared ownership of project files.

## What Changes

- Require complete evidence before retiring routes and use standards-based warning headers.
- Align testing, lint, generated artifacts, compatibility and delivery guidance with the actual tooling.
- Exercise the documented SQL and response helper in isolated fixtures.

## Impact

Thirteen rules, one reference and one offline test. No live infrastructure, repository settings or production data changes.
