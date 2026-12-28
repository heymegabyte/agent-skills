# Archive readiness for shared capabilities

## Decision

OpenSpec 1.15 takes the purpose from the first change that creates a specification.
The [merge implementation](https://raw.githubusercontent.com/Fission-AI/OpenSpec/v1.15.0/src/core/specs-apply.ts) preserves an existing purpose.
Supply the same purpose in every pending change for a shared capability so maintainers can archive them in either order.

## Evidence

- At 66bbec92 the [strict validator](https://raw.githubusercontent.com/Fission-AI/OpenSpec/v1.15.0/src/core/validation/validator.ts) accepted 540 items. The executive handoff had an informational archive refusal. Archiving a temporary copy failed.
- Declaring the requirement as an addition fixed the refusal. The resulting specification contained a placeholder and failed strict validation until the delta supplied a purpose.
- With that correction, 459 of 528 independently merged changes produced placeholder purposes. They covered 400 capabilities.
- For 23 shared capabilities, compare each of the 82 original deltas byte for byte after removing the added purpose. Merge each group in ascending and descending change-name order in separate temporary directories.
- All 164 intermediate results passed strict content validation. Each final document preserved every requirement and scenario, with identical purpose text in both orders.
- 377 independent changes still create placeholders. Strict validation of active deltas alone cannot establish the quality of the resulting baselines.

## Handoff and validation

### tests/openspec-archive-readiness.test.mjs

- Lines 1–4. Run assertions and launch the local validator from a Node test. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 5–21. Inspect individual issues even when the aggregate result passes. [raw.githubusercontent.com](https://raw.githubusercontent.com/Fission-AI/OpenSpec/v1.15.0/src/core/validation/validator.ts).
- Lines 22–32. Check a refusal, an unrelated advisory, an empty report and a mismatched count. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 33–45. Bound runtime and output and surface a missing CLI as a skip. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/child_process.html).

### openspec/changes/native-executive-handoff/specs/ceo-router/spec.md

- Lines 1–6. Create the initial specification with an explicit purpose. [raw.githubusercontent.com](https://raw.githubusercontent.com/Fission-AI/OpenSpec/v1.15.0/src/core/specs-apply.ts).
- Lines 7–15. Preserve the original classification requirement and handoff scenario. [raw.githubusercontent.com](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/concepts.md).

### openspec/changes/native-executive-handoff/design.md

- Lines 1–13. Verify a single JSON receipt and the caller predicates independently of dispatch. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/child_process.html).
- Lines 14–21. Inspect informational findings before attempting an archive. [raw.githubusercontent.com](https://raw.githubusercontent.com/Fission-AI/OpenSpec/v1.15.0/src/core/validation/validator.ts).

### openspec/changes/native-executive-handoff/tasks.md

- Lines 1–6. Exercise the full surface and classification matrix. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 7–11. Repeat archive in a temporary store without moving the active change. [raw.githubusercontent.com](https://raw.githubusercontent.com/Fission-AI/OpenSpec/v1.15.0/src/core/archive.ts).

### bin/estate-ceo-command-router.ts

- Lines 1–12. Enumerate classification labels independently of host actions. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 13–30. Preserve the public handoff and specialist turn shapes. [www.typescriptlang.org](https://www.typescriptlang.org/docs/handbook/2/objects.html).
- Lines 31–38. Check shared platform terms with editorial exclusions. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Word_boundary_assertion).
- Lines 39–44. Classify publishing requests before budget concerns. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Word_boundary_assertion).
- Lines 45–51. Recognize financial keywords without reading actual balances. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Word_boundary_assertion).
- Lines 52–58. Classify audit terms without claiming that an audit ran. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Word_boundary_assertion).
- Lines 59–68. Recognize architecture requests and retain a general fallback. [developer.mozilla.org](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/Word_boundary_assertion).
- Lines 69–76. Measure local classification time. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/perf_hooks.html).
- Lines 77–90. Issue a trace ID and leave both response channels empty. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/crypto.html).
- Lines 91–96. Run the CLI only on direct execution. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/esm.html).
- Lines 97–107. Read host arguments and emit a single receipt. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/process.html).

### tests/ceo-handoff.test.mjs

- Lines 1–17. Define six prompt classes and four host surfaces. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 18–21. Inspect source for known retired side effects. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/fs.html).
- Lines 22–35. Assert unhandled status, attribution, timing and prompt omission. [nodejs.org](https://nodejs.org/api/assert.html).
- Lines 36–47. Check the complete matrix and count independent traces. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 48–58. Exercise direct process invocation for every surface. [nodejs.org](https://nodejs.org/docs/latest-v24.x/api/child_process.html).

## Capability references

The references below inform each purpose. Local scenario wording and provider choices remain repository decisions.

- [archive-provenance](https://git-scm.com/docs/git-rev-parse) — Verify historical decisions against the exact revisions and captured records so later changes cannot silently alter the evidence.
- [catalog-guides](https://llmstxt.org/) — Help offline readers find packaged skills, profiles and conventions through reproducible guides that preserve source content.
- [change-ownership-workflow](https://github.com/Fission-AI/OpenSpec/blob/main/docs/concepts.md) — Keep one agent accountable for each change across concurrent sessions, checkpoints and handoffs. Verify that repeated setup preserves ownership.
- [editorial-readback](https://nodejs.org/api/esm.html) — Retrieve approved editorial revisions through the selected renderer without invoking legacy publishing operations or mixing builds.
- [fleet](https://git-scm.com/docs/git-worktree) — Verify runner readiness and worker outcomes so operators can resume incomplete work, reconcile uncertain results and safely retire disposable resources.
- [fleet-replies](https://nodejs.org/api/child_process.html) — Accept complete provider replies within memory limits and avoid repeating work when a provider stops after a tool action.
- [fleet-sync](https://docs.paperclip.ing/api/agents) — Preview fleet configuration offline, apply reviewed changes to the intended agents and verify the result while preserving operator settings.
- [lint-hooks](https://git-scm.com/docs/githooks) — Run repository checks predictably with the selected Node runtime and local tools. Preserve diagnostics and prevent failed checks from appearing successful.
- [lint-reports](https://nodejs.org/api/test.html) — Tell maintainers which checks ran, failed or were skipped. Preserve blocking failures and flag contradictory results in both human and machine reports.
- [openapi-forge](https://spec.openapis.org/oas/v3.1.1.html) — Generate consistent skill clients and tools from OpenAPI operations while preserving existing files and the outcomes of audited calls.
- [openclaw-fleet](https://docs.openclaw.ai/gateway/security) — Route work to approved models and gateways, isolate credentials and evidence, and verify readiness before dispatch or deployment.
- [opencode-context-routing](https://opencode.ai/docs/plugins/) — Preserve the caller’s graph and evidence settings when shell output filtering is unavailable. Report which presentation mode actually ran.
- [orchestration](https://json-schema.org/understanding-json-schema/reference/object) — Resume a run from validated checkpoints without losing ownership, dependencies or newer work. Require consistent evidence for each recorded outcome.
- [package-inventory](https://docs.npmjs.com/cli/v11/commands/npm-pack) — Compare intended release contents with actual package inventories so missing, changed or unintended files are caught before publication.
- [prompt-hydration](https://repomix.com/guide/configuration) — Prepare scoped project context and versioned evidence for engineering decisions. Preserve required reviews and connect each planned task to verifiable outcomes.
- [site-generation](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) — Generate accessible websites that protect visitor privacy. Verify public content, routes, assets and offline behavior through build evidence and rendered reviews.
- [skill-delivery](https://agentskills.io/specification) — Deliver each advertised skill with its supporting resources and current platform guidance. Keep installed copies usable away from the source checkout.
- [skill-discovery](https://agentskills.io/specification) — Help people and agents find the right skill through task-specific descriptions and reliable indexes. Report differences between generated copies and source metadata.
- [skill-metadata](https://yaml.org/spec/1.2.2/) — Keep names, descriptions, routing fields and references consistent across source skills, generated catalogs and release archives.
- [skill-routing](https://agentskills.io/client-implementation/adding-skills-support) — Select relevant skills and their dependencies within budget using the request, project and session. Preserve permissions and evidence when handing off work.
- [skills-gateway](https://spec.commonmark.org/0.31.2/) — Let clients find and retrieve skills, references and sections without losing Markdown content or mixing revisions across pages.
- [telemetry](https://opentelemetry.io/docs/security/handling-sensitive-data/) — Protect sensitive data and preserve trace context while distinguishing measurements, local records and collector acknowledgments. Identify estimates and unknown outcomes.
- [typed-engineering-workflow](https://ts-morph.com/manipulation/renaming) — Guide TypeScript changes through compiler and navigation checks that protect public interfaces and runtime behavior.
