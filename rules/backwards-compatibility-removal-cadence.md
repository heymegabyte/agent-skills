---
last_reviewed: 2026-06-29
superseded_by: null
name: "backwards-compatibility-removal-cadence"
priority: 2
pack: "core"
triggers:
  - "deprecate"
  - "deprecated"
  - "remove endpoint"
  - "remove column"
  - "drop column"
  - "breaking change"
  - "migration path"
  - "cleanup"
  - "dead code"
  - "unused route"
  - "semver"
  - "v2"
paths:
  - "drizzle/**"
  - "migrations/**"
  - "src/worker/routes/**"
  - "workers/**"
  - "CHANGELOG.md"
  - "package.json"
---

# Backwards-Compatibility Removal Cadence

Use these estate minimums unless a longer support commitment applies. Publish the earliest eligible date and reassess before removal.

## Deprecation timeline (four stages)

1. Announce on day 0 with changelog, migration steps, owner and user-facing notice where applicable.
2. Soft-warn on day 1. Keep the contract working and measure calls.
3. Hard-warn on day 31. Maintain service, contact affected owners through authorized channels and verify migrations.
4. Remove no earlier than day 61 after drift checks, independent usage confirmation and seven complete days without calls. Delay for unknown consumers or missing evidence.

Only internal tooling without external consumers may compress to 14 days. Require zero rollout for 30 days and 14 verified idle days. Exclude payment and auth routes. Preserve both warnings and all authorization gates.

## 90-day no-use rule

Review candidates after 90 days of verified inactivity. Check scheduled work, retention and instrumentation before deciding. Zero rollout alone cannot authorize deletion.

## Soft-warn implementation

Use `Deprecation` with `@` plus epoch seconds and `Sunset` with a later HTTP-date. Keep existing links and append the replacement. See the [tested examples](../reference/backwards-compatibility-removal-cadence.md).

## Hard-warn / Remove: 410 Gone handler

Only after authorized permanent removal, serve 410 with migration guidance for at least 30 days. Retain access controls. Verify explicit cache policy and recovery.

## Breaking-change semver discipline

For stable public APIs, deprecation or a compatible new feature requires a minor release. Incompatible changes require a major release. A private refactor alone does not.

## migration-agent invocation

Give the change owner a client inventory, contract fixtures and recovery plan. Add and backfill first, switch readers and writers, then obtain separate authorization for destructive migrations.

## Changelog discipline

Document method, path or field, dates, replacement, migration and support path. Record internal changes in the internal log.

## Anti-patterns

Never infer inactivity from missing data, remove during a warning stage or shorten an existing commitment.

## Cross-links

See `[[drift-detection]]`, `[[feature-flags]]`, `[[customer-facing-changelog]]` and `[[blast-radius-minimization]]`.
