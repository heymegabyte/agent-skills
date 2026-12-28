# Tasks

## 1. Guardrails and deterministic contract tests

- [x] 1.1 Reinspect `git status` and diffs for every planned target, record overlapping user-owned edits, and verify the implementation plan avoids or deliberately merges each overlap without reverting unrelated work.
- [x] 1.2 Add a narrow doctrine validator and regression tests under `scripts/` that assert the two canonical rules exist, required floor/ceiling/evidence/sufficiency/OpenSpec semantics are present, architect markers remain required, and known unbounded contradictory formulations are rejected; verify the new test suite fails against the pre-change doctrine and passes after implementation.

## 2. Canonical outcome and context contracts

- [x] 2.1 Create `rules/intent-complete-delivery.md` with ranked evidence, explicit-request floor, authority ceiling, assumption handling, bounded adjacent scope, and outcome-based completion; verify rule frontmatter, cross-links, and doctrine tests pass.
- [x] 2.2 Create `rules/context-hydration.md` with source authority order, material-task intake, hydration sufficiency and stop conditions, conflict handling, OpenSpec reconciliation, and meaningful microtask criteria; verify the router can index the rule and doctrine tests pass.
- [x] 2.3 Add compressed canonical references to `CLAUDE.md`, `AGENTSKILLS.md`, and a new or existing `_kernel/standards.md` anchor without duplicating the full contracts; verify each surface states the same floor/evidence/ceiling model and stays within its repository size/style constraints.

## 3. Doctrine reconciliation

- [x] 3.1 Update `rules/predictive-completeness.md` and `rules/working-backwards.md` so predictions begin from the evidence-backed desired outcome and remain bounded by explicit exclusions and authority; verify their specialized mechanisms remain intact and doctrine tests detect no literal-only or speculative-scope path.
- [x] 3.2 Reconcile `rules/feature-expansion-mandate.md`, `rules/auto-integrate-recs.md`, `rules/extra-mile.md`, and `rules/context-spillover.md` with the new evidence and authority filters, preserving high initiative while removing conflicting “implement every plausible idea” implications; verify targeted searches and doctrine tests show no contradictory absolute remains.
- [x] 3.3 Update `rules/openspec-operating-contract.md` to require hydrated-context sufficiency, complete outcome-to-capability mapping, and meaningful independently verifiable microtasks while preserving its permissions and architect-role gates; verify OpenSpec guidance agrees with both capability specs.
- [x] 3.4 Review `rules/full-autonomy.md` and other directly cross-linked autonomy/context rules for semantic conflicts, merge only required wording while preserving existing user changes, and verify the final diff contains no unrelated rewrites.

## 4. Skill-level behavior propagation

- [x] 4.1 Update `01-operating-system/SKILL.md` so intent-complete delivery and context-hydrated OpenSpec planning participate in priority, autonomy, conflict resolution, and done definitions; verify the canonical and generated operating-system skill both expose the bounded doctrine.
- [x] 4.2 Update the smallest relevant set of `02-goal-and-brief`, `04-preference-and-memory`, `05-architecture-and-stack`, `06-build-and-slice-loop`, `07-quality-and-verification`, and `14-independent-idea-engine` skill sources so intake, architecture, implementation, recommendation, and verification phases consume the same desired-outcome contract; skip any file whose existing behavior is already complete and verify every edit adds a distinct phase responsibility rather than duplicate prose.
- [x] 4.3 Add or update skill examples covering an evidence-backed adjacent requirement, a speculative enhancement that must not ship, a material ambiguity requiring a decision, and a literal-pass/outcome-fail verification case; verify the doctrine validator recognizes all four boundary examples.

## 5. Routing, packaging, and generated consumers

- [x] 5.1 Register the two rules in `_router.md` and the minimal applicable pack manifests, update declared dependencies/cross-links, and verify `python3 bin/skill-router.py route` selects them for material architecture, OpenSpec, context-loading, and “what I want, not only what I ask” probes without making unrelated narrow prompts exceed routing budgets.
- [x] 5.2 Run repository-owned generators for `.agents/skills/` and other declared harness artifacts rather than editing generated adapters; verify `node bin/gen-codex-skills.mjs --check` reports no drift and generated files contain no host-specific path leaks.
- [x] 5.3 Update concise repository documentation or changelog surfaces required by the changed doctrine and verify all new references resolve through `scripts/validate-skills.sh` and cross-link audits.

## 6. Integrated verification and handoff

- [x] 6.1 Run `openspec validate intent-complete-context-hydrated-delivery --strict` and repair every specification or artifact warning before implementation handoff is considered complete.
- [x] 6.2 Run `python3 -m unittest bin/__tests__/skill_router_test.py -v`, `node bin/check-route-health.mjs`, `node bin/gen-codex-skills.mjs --check`, `node bin/check-package-closure.mjs`, `scripts/validate-skills.sh`, and `node scripts/validate-packs.mjs`; repair failures caused by this change and distinguish unrelated pre-existing failures with evidence.
- [x] 6.3 Run the new doctrine regression suite plus relevant cross-link, instruction-file, near-duplicate, and route probes; verify canonical wording is non-duplicative, generated outputs are fresh, and both capability scenarios are represented.
- [x] 6.4 Run `node bin/run-perfect-loop.mjs` as the bounded final check, inspect the exact final diff and `git status`, and verify only authorized canonical, generated, validation, and OpenSpec files changed while unrelated quality/testing work remains intact.

## 7. End-of-pass ecosystem and observability closure

- [x] 7.1 Extend the intent-complete capability contract and canonical instruction surfaces so every prompt pass implements safe in-scope recommendations, evaluates beneficial parallel contributions to `theme.tools`, `install.doctor`, `agent-skills`, touched repositories, and reconciles relevant documentation and durable code comments without inventing churn or authority.
- [x] 7.2 Require PostHog, GA4, GTM, Langfuse, and Sentry as consent-aware, redacted, correlated, environment-scoped design integrations whose completion requires observed delivery evidence, with precise BLOCKED status for missing external proof.
- [x] 7.3 Regenerate owned adapters and run narrow doctrine plus repository validation, preserving unrelated concurrent work and reporting any pre-existing failures separately.

## Workflow follow-up

- Register or update a linked Paperclip issue only when external-communication authority is available.
- After implementation verification and review requirements pass, sync the delta specs to main specifications and archive the OpenSpec change through the repository's native workflow.
