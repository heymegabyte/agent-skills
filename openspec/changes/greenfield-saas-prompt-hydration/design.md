# Design: Portable Prompt Hydration and Recursive Greenfield SaaS Cascade

**Architect:** codex

**Architect Role:** assigned

## Architecture

`bin/prompt-hydrator.ts` is the shared runtime and CLI. It accepts a verbatim prompt and checkout, discovers applicable instructions, active OpenSpec work, dependency versions and relevant source/test surfaces, then returns a versioned `HydratedPrompt` document. Stable evidence identifiers are content-addressed; provenance, confidence, inclusion reasons, assumptions, conflicts and omissions remain explicit. Environment-shaped secrets and sensitive values are redacted before diagnostics or tracing.

Greenfield classification is conservative: complete-product/build/clone language without a narrow-fix signal selects `greenfield-saas`; bug/focused/prototype language remains `focused-change`. The cascade uses capability templates and recursive implication rules to create hundreds of focused prompts for a sizable reference-product clone without embedding fabricated research observations. Seeded Notion knowledge is labelled `inferred-baseline`; live behavior remains `unverified` until primary-source or authorized-interface research supplies evidence.

Each research prompt carries objective, evidence IDs, dependencies, expected output and follow-up questions. Deduplication produces one canonical owner per workflow. Trace records connect product goal → capability → workflow → requirement → scenario → test → verification. Generated OpenSpec uses the installed repository convention and is emitted to a requested directory, never silently written during explain/read-only use.

Adapters consume the structured artifact or readable brief. Claude Code reaches the workflow through the canonical always-loaded operating-system/one-line SaaS entry point and router. Codex consumes regenerated `.agents/skills/01-operating-system.md`; OpenCode and hookless hosts use the explicit CLI. Serena, Context7, Repomix, theme.tools and install.doctor checks are represented as bounded discovery providers with deadlines and local fallbacks rather than mandatory network dependencies.

Langfuse receives metadata only through the existing fail-open 2500 ms client when explicitly enabled. Promptfoo coverage is added only when its configured harness exists; deterministic local tests remain the acceptance authority.

### Durable theme.tools research rail

The fast `UserPromptSubmit` hook remains offline and network-free. Material execution composes `runEvidenceGatedPipeline` with a thin `ThemeToolsResearchRail` only after hydration classifies research as `refresh` or `required`. The rail invokes the canonical `theme-research` JSON-stdin broker owned by `@theme.tools/crawl-research`; endpoint and service identity remain host configuration and never enter argv, prompts, artifacts, or logs.

The broker owns durable start, bounded inspection polling, cancellation, report retrieval, and the canonical routable-evidence projection. Agent-skills validates the versioned, tenant/environment-scoped projection, maps only retained findings into its existing research receipt, writes a mode-0600 temporary artifact for the post-research `skill-router.py` pass, and deletes the file after routing. It does not synthesize source URLs, dates, readiness, citations, or routing tags. `none` decisions never invoke the broker. Partial terminal results remain partial, and failed or unauthorized research cannot close a decision-readiness domain.

## Verification

- Unit and CLI tests prove verbatim preservation, redaction, stable evidence IDs, context discovery, mode classification and deterministic output.
- The exact input `clone Notion` must discover page editing, sharing, database views, sign-in email change, invitation revocation, page moves and trash restoration; exceed 200 research prompts and 200 substantive scenarios; preserve recursive parentage; emit valid OpenSpec-shaped files and traceability; and queue at least one concrete gap.
- A focused mega-menu bug fixture must remain on the narrow workflow.
- Router tests must select hydration/greenfield guidance for the clone fixture without expanding the bug fixture.
- Rail tests must prove `none` performs no process invocation; `refresh|required` use one brokered run with bounded budgets; scoped routable evidence drives a post-research pass; partial results remain honest; malformed/cross-scope evidence fails closed; credentials never enter argv; and the temporary evidence file is removed.
- Canonical generator and repository validation commands must pass or record unrelated pre-existing failures separately.

## Rollback

Revert the canonical rule, TypeScript runtime/tests, skill/router updates and regenerated adapters together. Generated fixture output lives only in temporary test directories, so no data migration is required.
