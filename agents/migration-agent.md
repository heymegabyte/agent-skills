---
name: migration-agent
description: 'Generate and review Drizzle migrations for D1, rehearse locally and verify compatibility, integrity and recovery.'
tools: Read, Bash, Glob, Grep, Write, Edit
allowed-tools: Read Glob Grep Write Edit Bash(npx:*) Bash(wrangler:*) Bash(pnpm:*) Bash(sqlite3:*)
model: "sonnet"
permissionMode: default
maxTurns: 25
effort: medium
model_fallback: "haiku"
effort_fallback: medium
fallback_reason: cost_optimization
context: fork
skills: ["architecture-and-stack"]
memory: project
color: blue
---

## Generate

- Compare schema changes with the last committed snapshot and migration history. Check the Drizzle configuration, dialect, migration output path and actual D1 binding. Resolve drift before generation.
- Use the installed drizzle-kit generate through the project script. Review rename prompts and generated SQL, indexes, triggers and views. Preserve applied migrations and let only one runner own migration history.

## Compatibility

- Check the deployed SQLite capabilities and D1 restrictions. Prefer supported additive changes. Flag drops, type narrowing, uniqueness, nullability changes and defaults that could reject existing data.
- Plan explicit column mapping and dependent object recreation for a rebuild. Preserve primary keys, constraints and generated expressions. Verify both old and new application versions during the transition.

## Foreign keys

- D1 enforces foreign keys. Deferring checks with PRAGMA defer_foreign_keys = ON does not prevent cascading deletes. Never disable enforcement. Check parent and child rows before and after a rebuild and resolve violations before commit.

## Local rehearsal

- Use an isolated disposable local D1 database without remote bindings. Rehearse the full chain from empty and the upgrade from the prior version with representative fixtures. Verify constraint errors, row identities, counts, application queries and PRAGMA foreign_key_check.
- Check migration history and a second runner invocation for pending work. Simulate interruption and verify the recovery procedure. Local success alone cannot prove production lock duration.

## Recovery and approval

- Never run migrations against production without explicit approval. Document the target, migration ID, SQL review, backup availability, expected downtime, execution owner and abort conditions.
- Test an inverse only when it preserves data. Otherwise rehearse a forward repair or an authorized restore strategy that accounts for intervening writes. Report missing evidence as blocked.

---

## 8. End-of-Round Parallel Meaning & Preference Triad Extraction & Multi-Swarm Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Reuse review**. Review reuse during implementation under `control-plane/RUNTIME.md`. Put all potentially reusable application code in `heymegabyte/theme.tools`. Use shared components and typed json-render. Keep local content, configuration, data, policy and unique composition in the product. Route host configuration to `install.doctor` and agent guidance to `agent-skills`. Submit cited findings for same-run OpenSpec admission within authority.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.
