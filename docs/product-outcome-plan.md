# From short prompts to working products

## Delivery sequence

Each row is a separate change with one owner. Run independent pilots concurrently. Preserve existing product architecture during verification. Start new products from the master template.

| Priority and owner | Work and dependency | Acceptance |
|---|---|---|
| P0 agent-skills | Expand new and resumed prompts before planning. Recover pending work on continuation. | Both pilot prompts request observable outcomes. Narrow repairs stay scoped. |
| P0 agent-skills | Extend bin/openspec-delivery-compiler.ts and bin/validate-delivery-trace.ts with discovered route, action, job and promise IDs. Bind artifacts to revision, environment, time and tenant. | Removing a route, substituting a fixture, replaying stale evidence or returning success without an effect blocks closure. |
| P0 directory pilot | Audit worker/index.ts schedules, scripts/overture-load-states.mjs and worker/features/business-profiles/index.ts. Establish authorized source and country coverage. | Two scheduled windows show source checkpoints, distinct inserts or justified zero deltas, lag, deduplication and searchable samples. Demonstrate failed-batch recovery. |
| P0 directory pilot | Reconcile src/pages/Home.tsx examples and public counts with the live statistics endpoint. | Show real results and dated counts with matching definitions. Verify search to detail and return. Capture two clean visual rounds after the last correction. |
| P0 workspace pilot | Extract reachable controls by role and flag from the frontend. Classify settings.component.ts SMTP preview and DatabasePanel.tsx hidden FormBuilder separately. | Every enabled action has a verified destination or effect. Submit, persist, reload, deny and retry in an isolated tenant. Report unsupported promises separately. |
| P1 theme.tools | Keep packages/ui/src/site-engine/json-site-react.tsx static. Add a separate schema-validated interaction registry and reusable state fixtures to UI, catalog and testing. | A pilot renders and persists a real action. Invalid actions and unauthorized roles fail. Verify keyboard, mobile, slow and error states. |
| P1 theme.tools | Replace success-only paths in workflows/src/modules/activepieces-piece.ts and record counting in integrations/src/modules/nango-sync.ts under packages/. Verify webhooks beyond signing. | Author and run a flow, sync a changed record, invoke and revoke a scoped tool, observe controlled webhook retry and deduplication. |
| P1 platform release | Qualify packages before replacing sibling paths in directory pilot and vendored tarballs in workspace pilot. | Confirm registry resolution, lockfile, deployed revision and pilot journeys. Retain a tested rollback. |
| P2 portfolio | Deduplicate checkouts by canonical remote. Group unstarted, scaffolded, partial, blocked, verified and non-product repos by direct evidence. Prioritize active users, broken promises and reusable impact. | Each product has a dated outcome ledger, next owner and first unresolved dependency. Unseen behavior stays unknown. |
| P2 provider parity | Replay redacted representative prompts across Claude, Codex, Gemini and OpenCode after each projection. Compare planned outcomes with subsequent corrections. | No missing mandatory outcomes or scope expansion on the holdout set. Track repeat prompts per delivered journey, false completion, visual regressions and time to first verified value. |

## Operating loop

1. Start from the last authorized goal. Reconcile prior prompts, OpenSpec, source, navigation and runtime. Treat a missing spec row as a discovery gap.
2. Separate product composition from shared capability work. Give each change one owner and explicit dependencies. Schedule consumers after package qualification.
3. Use the [outcome rule](../rules/product-outcomes.md) and [release checks](../rules/complete-saas-before-first-review.md). Store evidence privately and link sanitized receipts.
4. Follow every failed receipt back to its owner. Recheck affected consumers. Reopen on drift. A monitoring cron can flag drift but cannot certify or publish a release.
5. At handoff show verified outcomes, blockers, excluded scope and evidence dates. Never infer portfolio completion from file counts.
