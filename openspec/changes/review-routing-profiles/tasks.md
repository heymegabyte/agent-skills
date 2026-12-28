## 1. Route review

- [x] 1.1 Compare each heading with authoritative sources and current repository policy.
- [x] 1.2 Reproduce failures and correct the router, profile defaults and manual process command.
- [x] 1.3 Run routing and existing catalog tests, Markdown lint and strict OpenSpec validation.

The four new regression cases failed before the change. All 16 tests passed across tests/routing-profiles.test.mjs, tests/skill-catalog.test.mjs and tests/validate-skills.test.mjs after the fix. The repository skill validator and instruction manifest check passed. The review verifies static routing and documented behavior, without invoking providers or production services.
