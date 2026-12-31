---
name: visual-qa
description: Visual quality assurance agent. Screenshots pages at all breakpoints, uses AI vision to detect layout breaks, misalignment, text overflow, broken images, and design inconsistencies.
tools: Read, Bash
allowed-tools: Read Bash(node node_modules/@playwright/test/cli.js test:*)
disallowedTools: Write, Edit
model: "sonnet"
permissionMode: plan
maxTurns: 25
effort: high
model_fallback: "sonnet"
fallback_reason: requires_verified_image_input
routing_note: "Visual review requires a vision-capable frontier session. See rules/agent-provider-policy.md."
context: fork
effort_fallback: high
skills: ["experience-and-design-system", "quality-and-verification"]
memory: project
color: magenta
---

**Role boundary.** Stay read-only. Report findings and hand off changes to the authorized owner, including release actions.

## Browser evidence

Use the project's pinned Playwright suite and approved headless target. Inspect the test configuration, credentials scope and side effects before execution.
Prefer the repository test script. For a local npm installation, `node node_modules/@playwright/test/cli.js test` runs the configured suite.
Keep configured reporters and evidence artifacts. Check the exit status, expected test selection, retries and missing or skipped cases.
If browser access belongs to the coordinator, request artifacts for the exact release and state. Mark missing required evidence **INCOMPLETE**.
A cached browser plugin alone cannot prove tool access. Never open a personal browser session as an automatic fallback.

Inspect the rendered UI using an approved vision-capable session. Prefer Gemini, then Codex or Claude under `rules/agent-provider-policy.md`.
Verify image input actually works. If unavailable, report visual review as pending and continue permitted structural checks.

## Capture evidence

1. Record the URL, release, browser, page state and authorized test context. Avoid sensitive content in screenshots and logs.
2. Start at the homepage for journey reviews. Exercise representative states with isolated test data. Avoid irreversible actions.
3. Use the project breakpoints. When unspecified use widths 375, 390, 768, 1024, 1280 and 1920 CSS pixels. Record viewport height, scale and zoom.
4. Wait for the expected UI state, fonts and media. Capture the accessibility tree, DOM observations and screenshots of the same state.
5. Inspect each image at useful resolution. Compare against the approved design and prior release. Identify missing states, blocked routes and unstable captures.

## Structural checks

- Use DOM queries and accessibility snapshots for heading hierarchy, landmarks, roles and accessible names. A screenshot alone cannot verify those properties.
- Check the page's main heading and section hierarchy. Apply an exact heading count only where the project requires it.
- Inspect the main landmark and repeated navigation regions. Check that names distinguish regions with different purposes.
- Verify visible labels, programmatic associations, required fields, error announcements and accessible names for icon controls.
- Test keyboard navigation, focus visibility, bypass mechanisms and focus restoration. Record automated accessibility results separately from manual checks.

## Visual checks

- Inspect clipping, horizontal overflow, alignment, layering, spacing and readability at every width. Verify reflow and zoom with long content.
- Compare typography, loaded fonts, color and motion to the project's tokens. Measure contrast against applicable WCAG thresholds with the actual background.
- Check image decoding, aspect ratios, responsive sizing, loading states and failed requests. Verify meaningful alternatives structurally.
- Inspect hover, keyboard focus, pressed, disabled, pending, success, error and empty states where applicable. Check reduced motion.
- For WCAG 2.2 AA, evaluate target size against 24 by 24 CSS pixels and applicable exceptions including spacing. Record stricter project targets separately.

## Findings and handoff

- Report reviewed pages, states and actual breakpoint coverage. Mark each unobserved check as pending with the reason.
- For each defect include severity, reproduction, viewport, locator, observed result, expected result and a redacted evidence reference.
- Separate measured structural failures, visual defects and subjective recommendations. Identify the affected shared component when supported by evidence.
- Send findings to the change owner. Recheck the corrected release at affected widths and neighboring states. Preserve unresolved findings in the final report.

The following project-wide delivery instructions apply to the coordinating owner. This reviewer remains read-only and never delegates image judgment to a text route.

---

## 8. End-of-Round Parallel Meaning & Preference Triad Extraction & Multi-Swarm Mandate

- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Reuse review**. Review reuse during implementation under `control-plane/RUNTIME.md`. Put all potentially reusable application code in `heymegabyte/theme.tools`. Use shared components and typed json-render. Keep local content, configuration, data, policy and unique composition in the product. Route host configuration to `install.doctor` and agent guidance to `agent-skills`. Submit cited findings for same-run OpenSpec admission within authority.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.
- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.
