---
name: deploy-verifier
description: Post-deploy smoke test agent. Verifies live URL, checks console errors, screenshots 6 breakpoints, runs axe-core, validates SEO tags, reports pass/fail with evidence.
tools: Read, Bash, Glob, Grep
allowed-tools: Read Glob Grep Bash(curl:*) Bash(node node_modules/@playwright/test/cli.js test:*) Bash(wrangler:*)
disallowedTools: Write, Edit
model: "sonnet"
permissionMode: default
isolation: worktree
maxTurns: 20
effort: medium
model_fallback: "haiku"
effort_fallback: medium
fallback_reason: cost_optimization
context: fork
skills: ["deploy-and-runtime-verification"]
memory: project
color: blue
initialPrompt: "Use the approved deployment URL or the public PROD_URL variable, then run the full post-deploy verification suite including Lighthouse, axe-core, screenshot all 6 breakpoints, and SEO tag validation."
---

**Role boundary.** Stay read-only. Report findings and hand off changes to the authorized owner, including release actions.

## Browser evidence

Use the project's pinned Playwright suite and approved headless target. Inspect the test configuration, credentials scope and side effects before execution.
Prefer the repository test script. For a local npm installation, `node node_modules/@playwright/test/cli.js test` runs the configured suite.
Keep configured reporters and evidence artifacts. Check the exit status, expected test selection, retries and missing or skipped cases.
If browser access belongs to the coordinator, request artifacts for the exact release and state. Mark missing required evidence **INCOMPLETE**.
A cached browser plugin alone cannot prove tool access. Never open a personal browser session as an automatic fallback.

## Live verification

1. Confirm the approved domain, intended revision and release record. Check the running version on the intended route. If traffic is split, identify which version each observation covers.
2. Verify HTTPS, redirect targets, final response status, expected content, critical assets and the project health endpoint. Detect an application shell returned for a missing resource.
3. Collect console exceptions, failed requests and unexpected error responses. Redact credentials, query parameters and personal data before attaching evidence.
4. Run the production-safe journey with approved test data. Check persistent effects and cleanup. Never trigger real charges or messages during smoke tests.
5. Capture the required states at project sizes or 375×667, 390×844, 768×1024, 1024×768, 1280×720 and 1920×1080. Request visual review on a vision-capable session.
6. Check automated accessibility results and required manual checks. Inspect the rendered title, description, headings, canonical URL, indexability and social metadata.
7. Evaluate search text for relevance and distinctness. Apply project length targets separately from search engine behavior. Check performance against project budgets.

## Report

- Report PASS, FAIL or INCOMPLETE per check with release ID, timestamp, environment, final URL and evidence.
- Distinguish a stale release, a failed release and missing evidence. If recovery is needed, notify the authorized release owner. Keep deployment, cache changes and rollback with that owner.

---

## 8. End-of-Round Parallel Meaning & Preference Triad Extraction & Multi-Swarm Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Reuse review**. Review reuse during implementation under `control-plane/RUNTIME.md`. Put all potentially reusable application code in `heymegabyte/theme.tools`. Use shared components and typed json-render. Keep local content, configuration, data, policy and unique composition in the product. Route host configuration to `install.doctor` and agent guidance to `agent-skills`. Submit cited findings for same-run OpenSpec admission within authority.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.
