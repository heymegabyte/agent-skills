# Keep decisions and completion grounded in evidence

- The prior operating guides treated example budgets as platform limits, prescribed a linear invoice lifecycle and required a fixed feature cut.
- They also described automatic communications and hooks as universal. The integration path referenced a nonexistent directory and provided no evidence-based convergence rule.
- Keep 30 decisions across seven phases. Use the existing provider, change ownership, visual review and convergence rules as the release authority.
- Apply the two-round rule only after the requested outcome is verified. Preserve incomplete items in a resumable checkpoint. Recording a recommendation grants no new authority.
- The current Workers documentation separates the uncompressed Worker upload from the individual asset limit. Recheck plan and date instead of freezing every quota in prose.
- The D1 sample is arithmetic with hypothetical traffic. The invoice table covers selected transitions. It excludes draft deletion and events that leave state unchanged other than a failed payment.

## Verification

- All five new tests failed against the earlier guides and passed after revision. They exercise file discovery, ordered decisions, invoice transitions, cost units and delivery requirements.
- The npm archive contained both exact guide files and all 15 referenced local targets with matching bytes. The heading check covers the referenced operating skill anchor.
- No live payments, deployments, external communications or provider changes were made. Examples describe acceptance scenarios.

## Section review

### 01-operating-system/architecture-thought-loop.md

- Lines 1–12. Describe scope and the decision record before reviewing alternatives. [docs.aws.amazon.com](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html).
- Lines 13–19. Tie plausible failures to signals and owners. [sre.google](https://sre.google/sre-book/postmortem-culture/).
- Lines 20–24. Turn inversion into a denial test at the tenant boundary. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).
- Lines 25–29. Keep authority and decision scope explicit. [docs.aws.amazon.com](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html).
- Lines 30–35. Separate Worker resource limits and static asset size. [developers.cloudflare.com](https://developers.cloudflare.com/workers/platform/limits/).
- Lines 36–36. Check D1 capacity and actual query behavior. [developers.cloudflare.com](https://developers.cloudflare.com/d1/platform/limits/).
- Lines 37–37. Limit KV to tolerable staleness. [developers.cloudflare.com](https://developers.cloudflare.com/kv/concepts/how-kv-works/).
- Lines 38–40. Check R2 compatibility and distinct operational constraints. [developers.cloudflare.com](https://developers.cloudflare.com/r2/api/s3/api/).
- Lines 41–45. Benchmark the relevant user journey and workarounds. [www.gov.uk](https://www.gov.uk/service-manual/design/map-a-users-whole-problem).
- Lines 46–52. Tie each story to an observable user benefit. [www.gov.uk](https://www.gov.uk/service-manual/agile-delivery/writing-user-stories).
- Lines 53–57. Map requirements to accountable decisions and acceptance criteria. [docs.aws.amazon.com](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html).
- Lines 58–62. Include recovery and return paths in the journey. [www.gov.uk](https://www.gov.uk/service-manual/design/map-a-users-whole-problem).
- Lines 63–67. Track sensitive data through telemetry and storage. [opentelemetry.io](https://opentelemetry.io/docs/security/handling-sensitive-data/).
- Lines 68–82. Use separate invoice branches and include failed payment and recovery. [docs.stripe.com](https://docs.stripe.com/invoicing/integration/workflow-transitions).
- Lines 83–84. Keep subscription access separate from invoice state. [docs.stripe.com](https://docs.stripe.com/billing/subscriptions/overview).
- Lines 85–91. Validate inputs and distinguish storage from response data. [zod.dev](https://zod.dev/basics).
- Lines 92–95. Bound retries and respect HTTP semantics. [www.rfc-editor.org](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2).
- Lines 96–97. Avoid duplicate writes after unknown outcomes. [docs.stripe.com](https://docs.stripe.com/api/idempotent_requests).
- Lines 98–102. Compare alternatives with the same criteria. [docs.aws.amazon.com](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html).
- Lines 103–107. Identify reversibility and the trigger for recovery. [sre.google](https://sre.google/workbook/canarying-releases/).
- Lines 108–112. Check compatibility dates and actual runtime behavior. [developers.cloudflare.com](https://developers.cloudflare.com/workers/runtime-apis/nodejs/).
- Lines 113–119. Simplify implementation without dropping requirements. [sre.google](https://sre.google/sre-book/eliminating-toil/).
- Lines 120–123. Measure initial and deferred costs separately. [web.dev](https://web.dev/articles/performance-budgets-101).
- Lines 124–125. Distinguish field evidence and repeatable laboratory tests. [web.dev](https://web.dev/articles/vitals).
- Lines 126–130. Pair threat categories with concrete controls. [owasp.org](https://owasp.org/www-community/Threat_Modeling).
- Lines 131–135. Include focus, keyboard and assistive technology checks. [www.w3.org](https://www.w3.org/TR/WCAG22/).
- Lines 136–140. Check narrow reflow and document applicable exceptions. [www.w3.org](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).
- Lines 141–146. Write truthful success and recovery content. [www.w3.org](https://www.w3.org/WAI/tutorials/forms/notifications/).
- Lines 147–149. Prioritize reader intent over keyword repetition. [developers.google.com](https://developers.google.com/search/docs/fundamentals/creating-helpful-content).
- Lines 150–151. Choose text alternatives according to image purpose. [www.w3.org](https://www.w3.org/WAI/tutorials/images/decision-tree/).
- Lines 152–156. Use descriptive headings and outcome-oriented actions. [www.w3.org](https://www.w3.org/WAI/tutorials/page-structure/headings/).
- Lines 157–164. Calculate daily D1 rows across the account. [developers.cloudflare.com](https://developers.cloudflare.com/d1/platform/pricing/).
- Lines 165–167. Separate CPU, request and storage billing windows. [developers.cloudflare.com](https://developers.cloudflare.com/workers/platform/pricing/).
- Lines 165–167. Model object storage and operations independently. [developers.cloudflare.com](https://developers.cloudflare.com/r2/pricing/).
- Lines 168–172. Keep unavailable authorization checks closed. [cheatsheetseries.owasp.org](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).
- Lines 173–176. Reconcile payment events and preserve pending work. [docs.stripe.com](https://docs.stripe.com/webhooks).
- Lines 177–179. Evaluate query plans before changing databases. [developers.cloudflare.com](https://developers.cloudflare.com/d1/best-practices/use-indexes/).
- Lines 180–181. Rehearse recovery within the supported window. [developers.cloudflare.com](https://developers.cloudflare.com/d1/reference/time-travel/).
- Lines 182–186. Record integration ownership and minimize sensitive observability data. [opentelemetry.io](https://opentelemetry.io/docs/security/handling-sensitive-data/).
- Lines 187–192. Trace causes until evidence runs out. [sre.google](https://sre.google/sre-book/postmortem-culture/).
- Lines 193–196. Examine downstream consequences under expected load. [sre.google](https://sre.google/workbook/non-abstract-design/).
- Lines 197–201. Remove avoidable work and preserve obligations. [sre.google](https://sre.google/sre-book/eliminating-toil/).
- Lines 202–207. Retain decisions, evidence and reopening criteria. [docs.aws.amazon.com](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html).
- Lines 208–211. Reconcile ambiguous payment attempts. [docs.stripe.com](https://docs.stripe.com/api/idempotent_requests).
- Lines 212–213. Exercise failure and duplicate delivery in a sandbox. [docs.stripe.com](https://docs.stripe.com/testing).

### 01-operating-system/autonomous-orchestrator.md

- Lines 1–12. Use active repository instructions and proportionate verification. [developers.openai.com](https://developers.openai.com/codex/guides/agents-md/).
- Lines 13–19. Establish the protected brief and link the actual architecture checklist. [docs.aws.amazon.com](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html).
- Lines 20–26. Separate discovered capabilities from authority. [modelcontextprotocol.io](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).
- Lines 27–31. Use verifiable scoped evidence for each integration. [playwright.dev](https://playwright.dev/docs/best-practices).
- Lines 32–36. Constrain provider and monitoring side effects. [opentelemetry.io](https://opentelemetry.io/docs/security/handling-sensitive-data/).
- Lines 37–41. Preserve architecture ownership and explicit dependencies. [docs.aws.amazon.com](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html).
- Lines 42–45. Isolate changes and retain honest review provenance. [git-scm.com](https://git-scm.com/docs/git-worktree).
- Lines 46–53. Verify behavior in isolation and on the integrated revision. [playwright.dev](https://playwright.dev/docs/test-assertions).
- Lines 54–59. Inventory workflows and assert visible results. [playwright.dev](https://playwright.dev/docs/best-practices).
- Lines 60–61. Combine manual and automated accessibility checks. [playwright.dev](https://playwright.dev/docs/accessibility-testing).
- Lines 62–66. Record comparable captures and repeat affected checks. [playwright.dev](https://playwright.dev/docs/test-snapshots).
- Lines 67–72. Bound retries and reconcile ambiguous writes. [sre.google](https://sre.google/sre-book/addressing-cascading-failures/).
- Lines 73–77. Record causes and recovery criteria. [sre.google](https://sre.google/sre-book/postmortem-culture/).
- Lines 78–81. Keep monitoring separate from one-time delivery. [sre.google](https://sre.google/sre-book/monitoring-distributed-systems/).
- Lines 82–84. Check observed hook effects in the installed client. [code.claude.com](https://code.claude.com/docs/en/hooks).
- Lines 85–88. Require release readback before closure. [sre.google](https://sre.google/workbook/canarying-releases/).
- Lines 89–94. Deduplicate improvement work and apply the shared stopping rule. [sre.google](https://sre.google/sre-book/eliminating-toil/).
- Lines 95–100. Preserve incomplete audit evidence and resume with current inputs. [docs.aws.amazon.com](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html).

### tests/architecture-guides.test.mjs

- Lines 1–9. Load both installed-source guides from a stable location. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 10–27. Check local filenames, registration and the referenced heading. [nodejs.org](https://nodejs.org/api/fs.html).
- Lines 28–35. Require seven phases and thirty named, populated checks. [nodejs.org](https://nodejs.org/api/test.html).
- Lines 36–45. Check selected invoice transitions against the provider lifecycle. [docs.stripe.com](https://docs.stripe.com/invoicing/integration/workflow-transitions).
- Lines 46–56. Recompute the daily row example. [developers.cloudflare.com](https://developers.cloudflare.com/d1/platform/pricing/).
- Lines 57–65. Guard against legacy instructions and missing completion conditions. [nodejs.org](https://nodejs.org/api/assert.html).
