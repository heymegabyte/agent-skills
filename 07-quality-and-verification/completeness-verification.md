---
name: "Completeness Verification"
version: "3.0.0"
updated: "2026-12-14"
description: "AI-powered visual inspection loop across every page/breakpoint/state until all required reviewers have verified the fixes. Done detector that prevents premature completion. 5-pass protocol."
related: visual-inspection-loop.md (3-round per-page), ui-completeness-sweep.md (pre-done placeholder detection)
---

# Completeness Verification Loop

> For internal review, follow the [visual inspection loop](../07-quality-and-verification/visual-inspection-loop.md). Use approved generation tools for new images. Check current pricing before allocating any generation spend.

## Review loop

1. Enumerate required routes and states. Exercise user journeys, inspect the accessibility tree and run axe.
2. Capture all six breakpoints. Follow the [visual inspection loop](visual-inspection-loop.md) for primary and independent reviews.
3. Resolve findings, then repeat checks on the affected routes. Verify the final build in full.
4. After three unsuccessful rounds, record unresolved findings and leave the gate incomplete.

## Record the review

Before capture, save an independent `scope.json` from the approved route and state inventory. Include every required reviewer and at least two distinct identities. This abbreviated example covers one state.

```json
{
  "url": "https://example.invalid/",
  "release": "build-42",
  "started_at": "2026-12-14T09:00:00Z",
  "pages": [{ "path": "/", "state": "default", "reviewers": ["primary", "independent"] }]
}
```

1. Copy `templates/qa-report.json` into a fresh run directory. The v2 draft is intentionally incomplete. Replace the old example and sign-off fields with new observations.
2. Record the same origin and release, browser version, theme and iteration. Duplicate the page block for each route and state. Give every file a distinct relative path under the report directory.
3. Capture viewport and full-page PNGs using Playwright `scale: 'css'`. Preserve one CSS pixel per image pixel. Use the dimensions below and keep each capture within 32 MiB and 16,777,216 pixels.
4. Store an axe-core JSON result per width and a full Lighthouse navigation JSON result per surface. Use the final canonical URL. Report unresolved axe checks and violations to the reviewer.
5. Record each file’s lowercase SHA-256 digest. Each review names the reviewer, both screenshot digests, a score out of ten and concrete notes. Preserve unresolved defects in `issues`.
6. Record interaction and manual accessibility results and the UTC completion time. Keep previous iterations separately. See `schemas/qa-report.schema.json` for the submission and scope fields.

From the checkout root, run the following command with Node 24 and locked dependencies installed.

```bash
node bin/check-qa-report.mjs "$RUN/report.json" "$RUN/scope.json"
```

- Exit 0 means the supplied local evidence passed. Exit 1 means findings remain. Exit 2 means evidence is incomplete or inconsistent.
- Verify release provenance, scope completeness, reviewer independence and the actual rendered experience separately. The checker trusts the declared identities and browser observations.
- Preserve unchanged evidence from each run. Never edit a failed artifact to produce a pass. Rerun the affected checks on the fixed release.

## Vision Analysis Prompt

- **Categories:** LAYOUT, TYPOGRAPHY, COLOR, CONTENT, INTERACTION, ACCESSIBILITY, POLISH, COMPLETENESS
- **Per issue:** Category, Severity (critical / major / minor / cosmetic), Location, Fix (specific CSS/HTML)
- **Production ready:** `{"status": "verified", "issues": []}`
- **Needs work:** `{"status": "needs_fixes", "issues": ["Describe the defect"]}`

## Provider priority

Use Claude Code for routine review and Codex for independent checks through the subscription wrapper. Preserve missing reviews as pending.

## Breakpoints

```typescript
const BREAKPOINTS = [
  { name: 'iPhone SE', width: 375, height: 667 },
  { name: 'iPhone 14', width: 390, height: 844 },
  { name: 'iPad', width: 768, height: 1024 },
  { name: 'iPad Landscape', width: 1024, height: 768 },
  { name: 'Laptop', width: 1280, height: 720 },
  { name: 'Desktop', width: 1920, height: 1080 },
];
```

## Convergence Criteria

1. Every route screenshotted at all 6 breakpoints
2. All required screenshot reviews meet the 9/10 release floor
3. All E2E tests pass
4. No new issues in last complete iteration
5. Human reviewer hasn't flagged additional issues
6. **Zero Recommendations Gate** — When asked "How can I improve this more?" AI genuinely has no recommendations. If it does → implement → re-verify → re-ask. Loop stops when AI's critical judgment says "genuinely complete."

## 5-Pass Verification Protocol (ALL must pass)

### Pass 1: Functional

Verify each route’s expected status, including redirects and deliberate error states. Submit forms, check outcomes and validate API results. Run the full E2E suite.

### Pass 2: Visual

Check each capture at all six sizes for overflow, overlap, typography hierarchy, brand consistency and missing media. Compare the viewport with the full page.

### Pass 3: Content

Zero placeholder text (Lorem / TBD / TODO / "coming soon" / sample data), copy specific to product, microcopy complete (labels, empty states, errors, tooltips), alt text on all images, Flesch ≥60.

### Pass 4: Technical

- Lighthouse performance ≥90, accessibility, best practices and SEO each ≥95.
- Apply the [paint and interaction budgets](../rules/ttfr-north-star.md) separately. Check field results where available.
- SEO (title + meta + H1 + canonical + JSON-LD + OG)
- Test keyboard navigation, accessible names and focus indicators manually. Require clean axe results and contrast of 4.5:1 for normal text or 3:1 for qualifying large text.
- Security (CSP, Zod, no `eval` / `innerHTML`)

### Pass 5: Business & Psychology

Serves actual user need, clear conversion path (CTA visible, value above fold), Peak-End Rule satisfied, social proof present, ethical persuasion only.

**Failure protocol:** Fix → re-deploy → re-run failed pass + all subsequent passes. Never skip.

## Review budget

Check quota before starting. Keep generation costs separate from internal review. Quota exhaustion leaves unfinished checks pending.

## Trigger Conditions

- User says "verify" / "check everything" / "is it done?"
- After deploy
- After design changes affecting multiple pages

## Anti-Patterns

- DO NOT skip breakpoints
- DO NOT mark verified without independent visual review
- DO NOT implement fixes without re-verifying
- Keep review and implementation independent
- DO NOT stop because "it's probably fine"
