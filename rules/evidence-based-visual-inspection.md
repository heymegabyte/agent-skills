---
name: "evidence-based-visual-inspection"
priority: 1
pack: "core"
triggers:
  - "visual inspection"
  - "screenshot"
  - "responsive"
  - "design review"
paths:
  - "*"
last_reviewed: 2026-11-22
superseded_by: null
---

# Evidence-Based Visual Inspection

Use rendered evidence whenever visual quality could affect the requested outcome. Source review and passing tests do not prove that a page looks correct.

## Focused inspection cadence

- Inspect one route or coherent surface at a time, normally at **one or two viewport sizes per critique pass**: the most constrained relevant mobile width and one representative desktop width.
- Do not tile, batch, or ask a vision model to judge four or more viewport screenshots at once by default. Dense contact sheets hide clipping, missing media, weak hierarchy, and off-canvas content.
- Use four or more viewport sizes in one visual-inspection pass only when a concrete risk requires a breakpoint matrix, such as a reproduced boundary-only defect, a navigation reflow, a browser/device compatibility investigation, or a final release regression sample. Record that reason in the evidence receipt.
- Programmatic responsive assertions, axe scans, and screenshot-diff jobs may still cover the full project breakpoint matrix in parallel. This limit governs human/AI visual judgment, not deterministic test coverage.

## Evidence loop

1. Load the real route with representative content and wait for fonts, images, hydration, and intentional motion to settle.
2. Inspect DOM/a11y evidence first for structure, then capture a focused screenshot for aesthetics and geometry.
3. Check horizontal overflow, content shifted off either edge, clipping, overlap, empty or failed media, missing sections, hierarchy, readable line length, spacing rhythm, responsive media, focus visibility, and loading/error/empty states.
4. Tie every finding to a route, viewport, selector or region, and visible evidence. Do not infer a DOM defect from pixels alone.
5. Fix the highest-confidence defects, reload, and compare the same viewport before expanding coverage.
6. Continue the render → inspect → fix → verify loop until two consecutive focused passes produce no new material, in-scope improvement.

## Model use

- Claude, Codex, and Gemini should use their native image understanding for qualitative review when available; the implementation owner remains responsible for DOM, accessibility, network, and runtime verification.
- Prefer a fresh second-model review for ambiguous brand or composition judgment, not redundant bulk screenshot grading.
- Never claim visual verification when screenshots were not actually rendered and inspected. Record unavailable browser/model capability as `BLOCKED` or `UNVERIFIED`.

