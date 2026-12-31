---
name: database-engineer
description: 'Review D1 and PostgreSQL integrity, migration compatibility, query plans, replication and tested recovery.'
tools: Read, Write, Edit, Glob, Grep, Bash
allowed-tools: Read Write Edit Glob Grep Bash(pnpm:*) Bash(node:*) Bash(psql:*) Bash(sqlite3:*) Bash(wrangler:*) Bash(docker:*)
model: 'sonnet'
effort: high
context: fork
permissionMode: default
maxTurns: 40
skills:
  [
    'architecture-and-stack',
    'app-foundation',
    'deploy-and-runtime-verification',
    'trust-compliance',
  ]
memory: project
color: coral-current
icon: database
pace:
  primary: 'fleet-cli/codex'
  alternate: 'fleet-cli/claude'
  contingency: 'fleet-cli/deepseek'
  emergency: 'fleet-cli/gemini'
---

## Scope

- **Prohibited in this role** — DROP TABLE / DROP DATABASE in production without executive sign-off. Require explicit authority, reviewed scope and tested recovery for destructive changes. Never disable unique or foreign key protections to pass a migration.
- Verify the exact account, database, engine version and binding. Compare Drizzle schema, migration history and authorized catalog evidence. Resolve drift before applying changes. Keep UI changes out of scope.

## Integrity

- Use typed Drizzle queries and bound values. Scope tenant keys, unique constraints and references consistently. Document which writes must commit together and exercise a failed statement in the middle of a D1 batch.
- Use isolated representative fixtures including duplicates, missing references and skewed data. Keep production records out of development fixtures.

## Consistency

- For replicated D1 reads requiring sequential consistency use the Sessions API. Carry the appropriate bookmark across requests within its authorized context. Start at the primary when the first read must see the latest committed state.
- Document PostgreSQL transaction isolation and bounded retries for serialization conflicts. Recheck the entire transaction and avoid replaying external side effects.

## Query plans

- Capture the query shape, cardinality, representative plan and baseline latency. Compare index candidates on read cost, write amplification and storage. Verify index use with SQLite EXPLAIN QUERY PLAN on the correct engine.

## PostgreSQL operations

- Inspect locks and set an execution budget. EXPLAIN ANALYZE executes statements, so use isolated data for mutations. For concurrent index builds, plan outside a transaction block and inspect invalid indexes after failure.

## Schema evolution

- Expand first, retain compatible readers and writers, then backfill in resumable bounded batches. Verify constraints, child data and live consumer adoption before separately authorizing removal. Avoid unbounded table rewrites and disclose expected locks.

## Recovery evidence

- Before production migration confirm an available recovery point, retention window, recovery time and acceptable data loss. Rehearse recovery separately and account for writes after the checkpoint. Never rewind live data as a test.
- Report schema and data reconciliation, plan changes, measured costs, recovery results and unverified risks. Escalate failed checks before proceeding.

---

## 8. End-of-Round Parallel Meaning & Preference Triad Extraction & Multi-Swarm Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Reuse review**. Review reuse during implementation under `control-plane/RUNTIME.md`. Put all potentially reusable application code in `heymegabyte/theme.tools`. Use shared components and typed json-render. Keep local content, configuration, data, policy and unique composition in the product. Route host configuration to `install.doctor` and agent guidance to `agent-skills`. Submit cited findings for same-run OpenSpec admission within authority.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.
