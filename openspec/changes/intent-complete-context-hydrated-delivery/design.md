# Design

> **Architect:** codex

**Architect Role:** assigned

## Context

See `proposal.md` for motivation and the two capability specs for normative behavior. The repository currently expresses related ideas across `CLAUDE.md`, `_kernel/standards.md#predict`, `rules/predictive-completeness.md`, `rules/feature-expansion-mandate.md`, `rules/auto-integrate-recs.md`, `rules/context-spillover.md`, `rules/agent-self-manages-context.md`, and `rules/openspec-operating-contract.md`.

Those sources do not yet share one bounded evidence model. Some wording treats every recommendable idea as mandatory, while other rules impose time, adjacency, authority, and design gates. The router also emits `rules/context-hydration` although no corresponding canonical rule file currently exists, making this change an opportunity to establish that missing owner without editing generated routing data directly.

The worktree contains unrelated quality/testing edits. Apply must avoid those files unless an overlap is required and must preserve all existing user changes.

## Goals / Non-Goals

**Goals:**

- Establish one canonical outcome contract that all concise surfaces reference.
- Make context hydration complete enough for the decision, explicitly bounded, and authority-aware.
- Make OpenSpec the material-work bridge from inferred outcome to capability contracts and meaningful microtasks.
- Reconcile conflicting scope-expansion language so initiative is strong without becoming unauthorized product invention.
- Propagate the doctrine through canonical sources, generated adapters, routing/packaging, and deterministic validation.

**Non-Goals:**

- Rewriting every repository rule that mentions autonomy, context, or completeness.
- Requiring OpenSpec for read-only answers or narrow non-material work.
- Loading the entire repository, all user history, or unrelated external research before every task.
- Allowing inferred intent to authorize production, paid, destructive, credential, account, legal, or external-communication actions.
- Changing application architecture, runtime behavior, or external services.

## Decisions

### 1. Introduce two canonical rule owners

Create `rules/intent-complete-delivery.md` for the outcome contract and `rules/context-hydration.md` for the hydration and OpenSpec handoff contract. Keep `CLAUDE.md`, `AGENTSKILLS.md`, the kernel, and skills concise by referencing these owners.

**Rationale:** One combined rule would become a catch-all, while distributing the doctrine only across existing rules would preserve ambiguity. Two owners match the two capabilities and allow independent routing and validation.

**Alternatives considered:**

- Expand only `rules/predictive-completeness.md`: rejected because context hydration and OpenSpec decomposition are distinct responsibilities.
- Put all wording in `CLAUDE.md`: rejected because every-session guidance must remain compressed and generated consumers need reusable canonical rules.

### 2. Use an evidence ladder plus a sufficiency gate

The context rule will define both source priority and the conditions that end exploration. “Fully loaded” means sufficient to state outcome, capability impact, constraints, observed state, assumptions, risks, dependencies, and acceptance evidence—not reading everything available.

**Rationale:** This prevents both premature architecture and context hoarding. It also converts a subjective phrase into behavior that can be reviewed and tested.

**Alternatives considered:**

- Fixed file checklist for every task: rejected because repositories and task classes differ.
- Token or file-count threshold: rejected because volume does not establish relevance or sufficiency.

### 3. Make the literal request a floor and authority a ceiling

The outcome rule will require completion of the explicit request plus strongly supported adjacent requirements, while treating permissions, explicit exclusions, approved architecture, and material user decisions as hard ceilings.

**Rationale:** This captures the user's desired philosophy without allowing “what the user wants” to become an excuse for mind-reading or scope expansion.

**Alternatives considered:**

- Literal-only compliance: rejected because it institutionalizes under-delivery.
- Implement every plausible recommendation: rejected because plausibility is weaker than evidence and may violate authority or product intent.

### 4. Reconcile, do not merely duplicate, existing doctrine

Update conflicting passages in predictive completeness, feature expansion, auto-integrate recommendations, extra-mile/context-spillover, autonomy, and OpenSpec governance to reference the new evidence and authority filters. Preserve their specialized mechanisms where compatible.

**Rationale:** Adding another rule without resolving contradictions would make agent behavior less deterministic.

**Alternatives considered:**

- Add cross-links only: rejected because current absolute language would still conflict.
- Delete the specialized rules: rejected because they contain useful task-specific mechanisms and historical lessons.

### 5. Treat OpenSpec task quality as a contract

Tasks will be grouped by meaningful independently verifiable outcomes. Each task must name canonical targets, dependencies, acceptance evidence, and validation; implementation trivia stays inside the task rather than becoming checklist noise.

**Rationale:** The user requested comprehensive microtask coverage, but excessive atomization reduces execution clarity and makes progress bookkeeping meaningless.

**Alternatives considered:**

- One task per file: rejected because file boundaries do not necessarily represent deliverable outcomes.
- High-level phases only: rejected because implementers could still miss propagation and validation surfaces.

### 6. Add deterministic doctrine validation

Extend or add narrow tests that assert required canonical phrases/links, rule registration, architect markers, generated adapter freshness, and absence of known contradictory absolutes. Reuse existing repository validators for packaging and generated outputs.

**Rationale:** Hooks and tests outrank prose. The doctrine should fail closed when future edits remove its boundaries or leave generated surfaces stale.

**Alternatives considered:**

- Rely on manual review: rejected because the repository explicitly prioritizes deterministic enforcement.
- Snapshot entire documents: rejected because snapshots create noisy failures unrelated to semantic guarantees.

## Risks / Trade-offs

- **[Risk] Stronger intent inference causes scope creep** → Require ranked evidence, direct outcome relevance, authority checks, and proportionate verification before adding scope.
- **[Risk] “Fully loaded” causes slow, indiscriminate exploration** → Enforce sufficiency stop conditions and explicitly prohibit volume-based hydration.
- **[Risk] Duplicate doctrine increases token load** → Keep concise surfaces referential and place full contracts only in the two canonical rules and OpenSpec specs.
- **[Risk] Existing absolute expansion rules contradict the new ceiling** → Audit and revise only the conflicting passages, then add semantic validation for the bounded formulation.
- **[Risk] New rule names drift from routing and packs** → Register canonical files, regenerate indexes/adapters, and run route-health and package-closure checks.
- **[Risk] Apply overlaps unrelated dirty files** → Recheck `git status`, inspect diffs before each overlap, and avoid touching current quality/testing changes unless required.

## Migration Plan

1. Reconfirm the working tree and preserve unrelated edits.
2. Add the two canonical rules and their validation fixtures/tests.
3. Update compressed doctrine surfaces and specialized rules to reference and conform to the new contracts.
4. Update relevant skills, router metadata, and pack membership from canonical sources.
5. Regenerate `.agents/skills/` and other repository-generated artifacts using owned generators.
6. Run narrow doctrine tests, OpenSpec strict validation, then the repository's shared router/schema/generator/package/skill/pack checks and bounded perfect loop.
7. Review the final diff for duplicated prose, contradictions, generated hand-edits, and unrelated-file changes.

Rollback is a normal revert of this change's canonical and generated files. Because the change introduces no runtime data migration or external state, rollback requires no compatibility bridge; generated artifacts must be regenerated from the reverted canonical sources.

## Open Questions

None. File-level placement may be adjusted during apply if repository generators reveal a more authoritative canonical owner, provided the two capability contracts and generated-surface consistency remain unchanged.
