# Route planning decisions and verify portable intake

The rule descriptions need distinct decision criteria. The old shell example interpreted a placeholder as input redirection and assumed Node could always load raw TypeScript under a dependency path. The installed wrapper already handles that boundary.

## Section research

### rules/context-hydration.md

- Lines 1–16. Explain which evidence a planning decision needs. Keep existing route and path selectors. [activation](https://agentskills.io/skill-creation/optimizing-descriptions), [skills](https://agentskills.io/specification).
- Lines 17–29. Resolve instructions and durable specifications before reading applicable source and tests. [code](https://code.claude.com/docs/en/memory), [specs](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/concepts.md).
- Lines 30–32. Use the published wrapper for portable intake. Separate protected inputs, sourced observations and authorization. [pack](https://docs.npmjs.com/cli/v11/configuring-npm/package-json), [types](https://nodejs.org/docs/latest-v24.x/api/typescript.html), [provenance](https://www.w3.org/TR/prov-o/).
- Lines 33–37. Check documentation versions against the dependency graph, record fallbacks and test assumptions against user needs. [ctx](https://context7.com/guides/versioned-library-documentation), [user](https://www.gov.uk/service-manual/user-research/start-by-learning-user-needs).
- Lines 38–43. Stop research when the explicit decision criteria have evidence. [eval](https://platform.openai.com/docs/guides/evaluation-best-practices), [mandate](https://www.anthropic.com/engineering/building-effective-agents).
- Lines 44–58. Keep one input mode per run. The actual Python parser uses mutually exclusive options and consumes the remaining tokens for a command. [arg](https://docs.python.org/3/library/argparse.html).
- Lines 59–66. Refresh after verification and assign shared capabilities to the owning package. The numeric cutoff and round count are local policy. [mandate](https://www.anthropic.com/engineering/building-effective-agents), [exports](https://nodejs.org/api/packages.html).
- Lines 67–75. Tie each workflow decision to acceptance evidence and a complete change. [specs](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/concepts.md), [flow](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/workflows.md).

### rules/evidence-gated-autonomous-orchestration.md

- Lines 1–9. State when the orchestration contract applies without changing priority or always-loaded paths. [activation](https://agentskills.io/skill-creation/optimizing-descriptions).
- Lines 10–18. Bind transitions to identifiable inputs, outputs, actors and observations. [provenance](https://www.w3.org/TR/prov-o/), [digest](https://slsa.dev/spec/v1.2/provenance).
- Lines 19–22. Distinguish collected evidence, irrelevant domains and external blockers. [user](https://www.gov.uk/service-manual/user-research/start-by-learning-user-needs), [eval](https://platform.openai.com/docs/guides/evaluation-best-practices).
- Lines 23–32. Keep review roles distinct from independence claims. The local conference table is authoritative for fallback and provider eligibility. [review](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/about-pull-request-reviews), [mandate](https://www.anthropic.com/engineering/building-effective-agents).
- Lines 33–38. Use one change per owner. Worktrees isolate edits, while dependency order and acceptance determine when work integrates. [git](https://git-scm.com/docs/git-worktree), [specs](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/concepts.md), [review](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/about-pull-request-reviews).
- Lines 39–45. Proceed within authority and isolate external decisions and approvals. [auth](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [mandate](https://www.anthropic.com/engineering/building-effective-agents).

### rules/greenfield-saas-prompt-hydration.md

- Lines 1–19. Distinguish a complete product request from a narrow correction. [activation](https://agentskills.io/skill-creation/optimizing-descriptions), [user](https://www.gov.uk/service-manual/user-research/start-by-learning-user-needs).
- Lines 20–28. Replace the shell redirection placeholder and direct TypeScript import with a quoted package path and standard input. [shell](https://www.gnu.org/software/coreutils/manual/coreutils.pdf#page=179), [types](https://nodejs.org/docs/latest-v24.x/api/typescript.html), [pack](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 29–33. The local CLI can exit successfully with no cascade. Separate the JSON envelopes and retain privacy for verbatim input. [schema](https://json-schema.org/understanding-json-schema/reference/object), [ot](https://opentelemetry.io/docs/security/handling-sensitive-data/).
- Lines 34–39. Route by scope and keep raw input out of diagnostics. [activation](https://agentskills.io/skill-creation/optimizing-descriptions), [ot](https://opentelemetry.io/docs/security/handling-sensitive-data/).
- Lines 40–45. Explore user journeys, unmet needs and failures. Deduplicate research tasks by objective. [user](https://www.gov.uk/service-manual/user-research/start-by-learning-user-needs), [journey](https://www.gov.uk/service-manual/user-research/creating-an-experience-map).
- Lines 46–51. Check exact library versions and compare included paths with the actual pack before sharing. [ctx](https://context7.com/guides/versioned-library-documentation), [repomix](https://repomix.com/guide/configuration).
- Lines 52–55. Bind roles and persistent effects to testable scenarios. [specs](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/concepts.md), [roles](https://playwright.dev/docs/auth).
- Lines 56–60. Test real user outcomes and retain evidence of unresolved blockers. [web](https://playwright.dev/docs/best-practices), [eval](https://platform.openai.com/docs/guides/evaluation-best-practices).

### rules/openspec-operating-contract.md

- Lines 1–16. Distinguish read-only work from durable changes and keep the delivery ledger separate from planning state. [specs](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/concepts.md), [traceEvidence](https://www.w3.org/TR/prov-dm/).
- Lines 17–25. Classify mutations, emergency restoration and unavailable paths before acting. [sre](https://sre.google/sre-book/incident-response/), [specs](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/concepts.md).
- Lines 26–37. Apply the repository lifecycle while reserving decisions that need external authority. [flow](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/workflows.md), [auth](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 38–49. Check available integration identifiers before initialization. Local OpenSpec 1.15.0 supports the listed tools and strict change validation. [cli](https://raw.githubusercontent.com/Fission-AI/OpenSpec/main/docs/cli.md), [docs](https://github.com/Fission-AI/OpenSpec), [devices](https://playwright.dev/docs/emulation).
- Lines 50–56. Keep the assigned architect and digest-linked authority evidence distinct from self-assertions. Eligibility is local policy. [digest](https://slsa.dev/spec/v1.2/provenance), [provenance](https://www.w3.org/TR/prov-o/).
- Lines 57–66. Preserve whole-change ownership and issue links where project authority permits. No issue writes occurred. [review](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/about-pull-request-reviews), [tasks](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue).

### rules/theme-tools-skill-integration.md

- Lines 1–13. Name the upstream package decision and consumer verification responsibility. [activation](https://agentskills.io/skill-creation/optimizing-descriptions), [exports](https://nodejs.org/api/packages.html).
- Lines 14–23. Use public exports and keep environment-specific code out of browser builds. Preserve local exceptions for product-specific work. [exports](https://nodejs.org/api/packages.html), [config](https://vite.dev/guide/env-and-mode).
- Lines 24–33. Verify release artifacts against the lockfile outside a linked development checkout. [npm](https://docs.npmjs.com/cli/v11/commands/npm-ci), [pack](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 34–40. Check responsive, keyboard and motion states in a browser. [web](https://playwright.dev/docs/best-practices), [devices](https://playwright.dev/docs/emulation), [w3](https://www.w3.org/TR/WCAG22/).
- Lines 41–48. Keep server diagnostics separate from session replay and test masking. [sentry](https://docs.sentry.io/platforms/javascript/guides/cloudflare/), [posthog](https://posthog.com/docs/session-replay/privacy).
- Lines 49–54. Route marketing consent, model tracing, runtime observations and synthetic evaluations independently. Timeout policy is local. [ga](https://developers.google.com/tag-platform/security/guides/consent), [langfuse](https://langfuse.com/docs/observability/features/masking), [cloud](https://developers.cloudflare.com/workers/observability/), [promptfoo](https://www.promptfoo.dev/docs/getting-started/).
- Lines 55–60. Require consent decisions and safe correlations before verifying delivery. [trace](https://www.w3.org/TR/trace-context/), [ot](https://opentelemetry.io/docs/security/handling-sensitive-data/), [ga](https://developers.google.com/tag-platform/security/guides/consent).
- Lines 61–63. Constrain workspace links to development evidence. Verify immutable package identity for release. [digest](https://slsa.dev/spec/v1.2/provenance), [npm](https://docs.npmjs.com/cli/v11/commands/npm-ci).

### tests/planning-discovery.test.mjs

- Lines 1–12. Read the same packaged rules with relative module resolution. [test](https://nodejs.org/docs/latest-v24.x/api/test.html), [pack](https://docs.npmjs.com/cli/v11/configuring-npm/package-json).
- Lines 13–26. Check distinct intake criteria in the five descriptions. [activation](https://agentskills.io/skill-creation/optimizing-descriptions), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 27–38. Verify that the conference, trace and package references resolve to the expected documents. [pack](https://docs.npmjs.com/cli/v11/configuring-npm/package-json), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 39–46. Check the shell example against the manifest before executing the known command. [spawn](https://nodejs.org/api/child_process.html), [shell](https://www.gnu.org/software/coreutils/manual/coreutils.pdf#page=179).
- Lines 47–61. Use an isolated home, bounded child processes and synthetic input with a newline and percent sign. [spawn](https://nodejs.org/api/child_process.html), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).
- Lines 62–70. Verify route and request preservation, no unapproved cascade and no change directory. [schema](https://json-schema.org/understanding-json-schema/reference/object), [test](https://nodejs.org/docs/latest-v24.x/api/test.html).

## External boundary

Repository policy governs ownership, authority, architecture roles, thresholds and trace labels. Offline wrapper checks demonstrate intake behavior only. They do not establish live provider access, authorization to dispatch or delivery to a production service.
