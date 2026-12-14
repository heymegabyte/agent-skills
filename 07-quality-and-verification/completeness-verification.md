---
name: "Completeness Verification"
version: "2.0.0"
updated: "2026-04-23"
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

Every route 200, forms submit correctly, interactive elements respond, API returns valid Zod shape, E2E green.

### Pass 2: Visual

AI screenshot critique at all six viewport sizes finds zero layout issues, no overflow/overlap, typography hierarchy clear, brand consistent. Passes "agency test."

### Pass 3: Content

Zero placeholder text (Lorem / TBD / TODO / "coming soon" / sample data), copy specific to product, microcopy complete (labels, empty states, errors, tooltips), alt text on all images, Flesch ≥60.

### Pass 4: Technical

- Lighthouse Perf ≥90
- LCP <2.5s, INP <200ms, CLS <0.1
- SEO (title + meta + H1 + canonical + JSON-LD + OG)
- a11y (skip link, ARIA, focus rings, 4.5:1, axe-core clean)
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
