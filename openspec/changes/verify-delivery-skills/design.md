# Delivery evidence by section

The repository defines its approval policy, release lease, workflows and performance budgets.
The sources below establish platform behavior and test mechanics. Review spans refer to the updated files.
Offline tests check instructional consistency. Live release outcomes still require the target repository and its approved environment.

## Reviewed sources

### 06-build-and-slice-loop/SKILL.md

- Lines 1–52. Keep routing terms and verify every listed reference as a local file. [Agent Skills](https://agentskills.io/specification).
- Lines 53–56. Define the slice as a working outcome in the affected surface. [Agile principles](https://agilemanifesto.org/principles.html).
- Lines 57–60. Start with a behavior example and preserve a single change owner. [Test driven development](https://martinfowler.com/bliki/TestDrivenDevelopment.html), [OpenSpec](https://github.com/Fission-AI/OpenSpec).
- Lines 61–67. Ground metadata in visible content and separate an isolated preview from release evidence. [Structured data](https://developers.google.com/search/docs/appearance/structured-data/sd-policies), [Static assets](https://developers.cloudflare.com/workers/static-assets/).
- Lines 68–73. Inspect actual states and accessible names for unfinished content. [WCAG](https://www.w3.org/TR/WCAG22/), [Testing Library](https://testing-library.com/docs/guiding-principles/).
- Lines 74–82. Check typed inputs, both flag states and user boundaries before launch. [Zod](https://zod.dev/basics), [OpenFeature](https://openfeature.dev/specification/sections/flag-evaluation/), [Isolation](https://playwright.dev/docs/browser-contexts).
- Lines 83–98. Use small Hono routes with typed request context. [Hono](https://hono.dev/docs/guides/best-practices).
- Lines 99–114. Keep React composition and measure Vite in the actual project. Remove a universal speedup claim. [React](https://react.dev/learn/thinking-in-react), [Vite](https://vite.dev/blog/announcing-vite8).
- Lines 115–123. Keep shared contracts separate from route components. [Project references](https://www.typescriptlang.org/docs/handbook/project-references.html), [Components](https://react.dev/learn/your-first-component).
- Lines 124–138. Isolate fixtures and keep the journey inventory alongside tests. [Test fixtures](https://playwright.dev/docs/test-fixtures), [Isolation](https://playwright.dev/docs/browser-contexts).
- Lines 139–150. Put release preparation before the tested commit. Check existing push triggers before promotion. [Branch protection](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches), [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/), [Cache variants](https://developers.cloudflare.com/cache/how-to/purge-cache/purge-by-single-file/), [Assertions](https://playwright.dev/docs/test-assertions).
- Lines 151–156. Require attributable testimony and cited claims. [Endorsements](https://www.ftc.gov/business-guidance/advertising-marketing/endorsements-influencers-reviews), [Structured data](https://developers.google.com/search/docs/appearance/structured-data/sd-policies).
- Lines 157–161. Keep the project language boundary and apply module layout to native tooling. [Go](https://go.dev/doc/modules/layout), [Workers best practices](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/).
- Lines 162–165. Require a distinct user need for each additional section. [Service design](https://www.gov.uk/service-manual/design).
- Lines 166–169. Carry the accepted contract into implementation. [OpenSpec](https://github.com/Fission-AI/OpenSpec).
- Lines 170–173. Review shared composition before adding local abstractions. [Components](https://react.dev/learn/your-first-component), [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/).
- Lines 174–178. Check worktree inventory and preserve unpublished changes. [Git worktrees](https://git-scm.com/docs/git-worktree).

### 07-quality-and-verification/SKILL.md

- Lines 1–58. Preserve routing and all declared references. [Agent Skills](https://agentskills.io/specification).
- Lines 59–62. Choose checks appropriate to the release surface. [Testing Library](https://testing-library.com/docs/guiding-principles/).
- Lines 63–70. Configure browser mode explicitly and use isolated projects. [Vitest](https://vitest.dev/guide/browser/), [Projects](https://playwright.dev/docs/test-projects), [Project references](https://www.typescriptlang.org/docs/handbook/project-references.html).
- Lines 71–83. Preserve local thresholds and supplement automated checks with manual review. [Accessibility testing](https://playwright.dev/docs/accessibility-testing), [WCAG](https://www.w3.org/TR/WCAG22/), [Lighthouse](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring).
- Lines 84–89. Verify agent availability and inspect proposed repairs, especially skipped cases. [Playwright agents](https://playwright.dev/docs/test-agents), [Playwright CLI](https://playwright.dev/docs/test-cli), [Videos](https://playwright.dev/docs/videos).
- Lines 90–97. Seed only prerequisites, isolate contexts and verify persisted results. [Test fixtures](https://playwright.dev/docs/test-fixtures), [Isolation](https://playwright.dev/docs/browser-contexts), [Assertions](https://playwright.dev/docs/test-assertions).
- Lines 98–103. Use one-based shards and merge results across configured projects. [Sharding](https://playwright.dev/docs/test-sharding), [Parallelism](https://playwright.dev/docs/test-parallel), [Projects](https://playwright.dev/docs/test-projects).
- Lines 104–108. Check required views and interactions before sampling more states. [WCAG](https://www.w3.org/TR/WCAG22/), [Screenshots](https://playwright.dev/docs/test-snapshots).
- Lines 109–113. Stabilize baseline environments and distinguish threshold from pixel count. [Screenshots](https://playwright.dev/docs/test-snapshots).
- Lines 114–118. Keep independent reviews separate from ownership. [Subagents](https://code.claude.com/docs/en/sub-agents), [Pull request reviews](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/about-pull-request-reviews).
- Lines 119–124. Separate per-visit measurements from population percentiles and soft navigation diagnostics. [INP](https://web.dev/articles/inp), [Web Vitals](https://web.dev/articles/vitals), [Long animation frames](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceLongAnimationFrameTiming), [Soft navigations](https://developer.chrome.com/docs/web-platform/soft-navigations-experiment).
- Lines 125–128. Observe response failures as well as request failures. [Network events](https://playwright.dev/docs/network), [Assertions](https://playwright.dev/docs/test-assertions).
- Lines 129–132. Keep dependent steps inside a single test. [Isolation](https://playwright.dev/docs/browser-contexts), [Parallelism](https://playwright.dev/docs/test-parallel).
- Lines 133–137. Verify executed assertions and inspect authored cross-project sources. [Assertions](https://playwright.dev/docs/test-assertions), [Project references](https://www.typescriptlang.org/docs/handbook/project-references.html).
- Lines 138–141. Retain the accepted requirements and record skips separately. [OpenSpec](https://github.com/Fission-AI/OpenSpec), [Playwright agents](https://playwright.dev/docs/test-agents).
- Lines 142–146. Verify shared harness packaging and worker boundaries. [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/), [Subagents](https://code.claude.com/docs/en/sub-agents).

### 08-deploy-and-runtime-verification/SKILL.md

- Lines 1–43. Preserve package, deployment and migration routing. [Agent Skills](https://agentskills.io/specification).
- Lines 44–49. Route package evidence, migration rehearsal and saved-plan review to existing modules. [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/), [OpenTofu](https://opentofu.org/docs/cli/commands/plan/), [D1 exports](https://developers.cloudflare.com/d1/best-practices/import-export-data/).
- Lines 50–64. Use one deployment authority, check candidate identity and verify live contracts. [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/), [Cache variants](https://developers.cloudflare.com/cache/how-to/purge-cache/purge-by-single-file/), [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110.html#name-410-gone), [Assertions](https://playwright.dev/docs/test-assertions).
- Lines 65–76. Use withdrawal status only for known safe public resources, then verify cached variants. [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110.html#name-410-gone), [Cache variants](https://developers.cloudflare.com/cache/how-to/purge-cache/purge-by-single-file/).
- Lines 77–86. Distinguish accepted outbound requests from observed delivery. [SES events](https://docs.aws.amazon.com/ses/latest/dg/monitor-sending-activity.html).
- Lines 87–102. Preserve retained assets and compare digests across release versions. [Version skew](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/), [Static assets](https://developers.cloudflare.com/workers/static-assets/).
- Lines 103–106. Stop at unresolved access. Remove machine paths and escalation to a broader credential. [Token scope](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/).
- Lines 107–111. Resolve the pinned toolchain and non-inherited bindings for the intended environment. [Wrangler installation](https://developers.cloudflare.com/workers/wrangler/install-and-update/), [Environments](https://developers.cloudflare.com/workers/wrangler/environments/).
- Lines 112–117. Confirm actual build connection, branch triggers and distinct configuration scopes. [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/), [Build configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/), [Wrangler](https://developers.cloudflare.com/workers/wrangler/configuration/).
- Lines 118–121. Keep secret values out of the build and check configuration by scope. [Runtime secrets](https://developers.cloudflare.com/workers/configuration/secrets/), [Variables](https://developers.cloudflare.com/workers/configuration/environment-variables/).
- Lines 122–127. Check plan-specific retention and actual backup availability before migration. [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/), [D1 limits](https://developers.cloudflare.com/d1/platform/limits/), [D1 exports](https://developers.cloudflare.com/d1/best-practices/import-export-data/).
- Lines 128–134. Separate Worker compatibility, database restoration and retained objects. Avoid assuming R2 bucket versioning. [Worker rollbacks](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/), [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/), [R2 compatibility](https://developers.cloudflare.com/r2/api/s3/api/), [Bucket locks](https://developers.cloudflare.com/r2/buckets/bucket-locks/).
- Lines 135–140. Treat traffic splits and metric gates as explicit operational choices. [Gradual deployments](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/gradual-deployments/), [Traces](https://developers.cloudflare.com/workers/observability/traces/).
- Lines 141–144. Watch browser events before the first navigation. [Network events](https://playwright.dev/docs/network).
- Lines 145–149. Exercise real interactions with isolated fixtures and avoid inferring field status from lab tests. [Projects](https://playwright.dev/docs/test-projects), [Turnstile testing](https://developers.cloudflare.com/turnstile/troubleshooting/testing/), [Lighthouse](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring).
- Lines 150–154. Attribute observed events to this operation and release. [Traces](https://developers.cloudflare.com/workers/observability/traces/), [Trace Context](https://www.w3.org/TR/trace-context/).
- Lines 155–159. Keep dispatch manual and respect repository protections. [Manual workflows](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow), [Branch protection](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches).
- Lines 160–163. Prepare notes with the candidate and retain deployment identity separately. [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
- Lines 164–167. Preserve requirement and release identity through handoff. [OpenSpec](https://github.com/Fission-AI/OpenSpec), [Gradual deployments](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/gradual-deployments/).
- Lines 168–172. Keep status and telemetry reusable across consumers. [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/), [Traces](https://developers.cloudflare.com/workers/observability/traces/).

### 25-quality-performance/SKILL.md

- Lines 1–16. Keep the quality triggers and expected outcomes discoverable. [Agent Skills](https://agentskills.io/specification).
- Lines 17–22. Distinguish local budgets, field percentiles and lab scores. [Web Vitals](https://web.dev/articles/vitals), [INP](https://web.dev/articles/inp), [Lighthouse](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring).
- Lines 23–28. Supplement automated results with keyboard, focus and complete-process checks. [WCAG](https://www.w3.org/TR/WCAG22/), [Accessibility testing](https://playwright.dev/docs/accessibility-testing).
- Lines 29–35. Separate deterministic fixtures from synthetic production evidence. [Test driven development](https://martinfowler.com/bliki/TestDrivenDevelopment.html), [Isolation](https://playwright.dev/docs/browser-contexts), [Browser Run](https://developers.cloudflare.com/browser-run/), [Sharding](https://playwright.dev/docs/test-sharding).
- Lines 36–40. Retain required visual states and assert expected error responses. [Network events](https://playwright.dev/docs/network), [Screenshots](https://playwright.dev/docs/test-snapshots).
- Lines 41–44. Check observed behavior and preserve unverified status for skips. [Assertions](https://playwright.dev/docs/test-assertions), [Playwright agents](https://playwright.dev/docs/test-agents).
- Lines 45–52. Preserve owner, review and release controls during concurrent work. [Pull request reviews](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/about-pull-request-reviews), [OpenSpec](https://github.com/Fission-AI/OpenSpec), [Branch protection](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches).
- Lines 53–57. Check released packages and apply the approved provider policy. [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/), [Subagents](https://code.claude.com/docs/en/sub-agents).

### 26-platform-delivery/SKILL.md

- Lines 1–16. Preserve hosting and rollback discovery. [Agent Skills](https://agentskills.io/specification).
- Lines 17–21. Select bindings by the capability required. [Workers](https://developers.cloudflare.com/workers/), [Workers best practices](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/).
- Lines 22–25. Use local isolation and explicit disabled defaults for new features. [Isolation](https://playwright.dev/docs/browser-contexts), [OpenFeature](https://openfeature.dev/specification/sections/flag-evaluation/).
- Lines 26–29. Keep worktree isolation and branch protection compatible. [Git worktrees](https://git-scm.com/docs/git-worktree), [Branch protection](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches).
- Lines 30–35. Coordinate push triggers, purge and release evidence. [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/), [Cache variants](https://developers.cloudflare.com/cache/how-to/purge-cache/purge-by-single-file/), [Assertions](https://playwright.dev/docs/test-assertions).
- Lines 36–41. Resolve named environments and recover data independently of Worker code. [Environments](https://developers.cloudflare.com/workers/wrangler/environments/), [Worker rollbacks](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/), [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/), [R2 compatibility](https://developers.cloudflare.com/r2/api/s3/api/).
- Lines 42–49. Preserve the single deployment authority through concurrent review. [Pull request reviews](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/about-pull-request-reviews), [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/), [OpenSpec](https://github.com/Fission-AI/OpenSpec).
- Lines 50–54. Keep the consumer and provider boundaries explicit. [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/), [Subagents](https://code.claude.com/docs/en/sub-agents).

### _kernel/standards.md

- Lines 23–29. Correct the inverted INP limit. Separate the local target from the inclusive ceiling and use field percentiles. [Web Vitals](https://web.dev/articles/vitals), [INP](https://web.dev/articles/inp), [Long animation frames](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceLongAnimationFrameTiming).

### tests/delivery-skills.test.mjs

- Lines 1–12. Load repository and package paths relative to the test module. [Node file system](https://nodejs.org/api/fs.html), [Node test runner](https://nodejs.org/api/test.html).
- Lines 13–22. Validate every reference using real file metadata. [Agent Skills](https://agentskills.io/specification), [Node file system](https://nodejs.org/api/fs.html).
- Lines 23–34. Check ordered steps, default flags and the release lease. [Node assertions](https://nodejs.org/api/assert.html), [OpenFeature](https://openfeature.dev/specification/sections/flag-evaluation/), [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/).
- Lines 35–45. Check environment, retention and rollback semantics in both release guides. [Environments](https://developers.cloudflare.com/workers/wrangler/environments/), [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/), [Worker rollbacks](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/), [R2 compatibility](https://developers.cloudflare.com/r2/api/s3/api/).
- Lines 46–54. Verify all three threshold statements agree. [Web Vitals](https://web.dev/articles/vitals), [INP](https://web.dev/articles/inp).
- Lines 55–62. Require isolated evidence and explicit handling of skipped work. [Isolation](https://playwright.dev/docs/browser-contexts), [Playwright agents](https://playwright.dev/docs/test-agents), [Node assertions](https://nodejs.org/api/assert.html).
