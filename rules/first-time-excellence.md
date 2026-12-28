---
name: "first-time-excellence"
priority: 2
pack: "website-build"
triggers:
  - "build"
  - "create"
  - "make"
  - "app"
  - "site"
  - "website"
  - "feature"
  - "implement"
  - "generate"
  - "ship"
  - "first time"
  - "polished"
  - "it factor"
  - "wow factor"
  - "excellent"
  - "gorgeous"
last_reviewed: 2026-10-05
superseded_by: null
---

# First-Time Excellence — Prompt-Independent ("it" factor first pass, "wow" after)

Turn a brief product request into a complete user journey and check the first screen, interaction states and accessibility before release.

## Prime Axiom (non-negotiable)

- **Output quality NEVER tracks input quality.** A thin, vague, lazy, or outright
  bad prompt must still yield an excellent, polished, complete product — first pass.
- Check repeated prompts for missed outcomes, changes in scope or duplicates before recording a lesson (see [[prompt-as-training-signal]]).
- The bar every ship must clear: **"Would a discerning user rave? Would Linear /
  Stripe / Vercel ship this?"** If no, it is not done.
- Two ordered promises: the **"it" factor** on first render (first 5 seconds), then
  the **"wow" factor** the deeper they go.

## A) Thin Brief → Excellent Product (follow for ANY prompt)

1. **Extract the Job, not the words.** Infer the underlying job-to-be-done — the
   progress the user seeks, their context, what they're firing. Build for the job;
   features are hypotheses.
2. **Interpret charitably + reframe.** Assume the smartest version of the request.
   Find the *right* problem before solving the literal one.
3. **Predict the full arc (the 80%).** Enumerate EVERY state up front: empty /
   loading / partial / error / success / success-with-data / permission / offline /
   retry / edge + duplicate input. Ship them all — unbuilt states are the gap a
   re-prompt exposes (see [[predictive-completeness]]).
4. **Decide, don't interrogate.** State explicit assumptions and proceed. Reserve
   questions for high-impact, irreversible, or goal-ambiguous forks only. Endless
   clarifying questions is itself a failure mode.
5. Preserve requested outcomes. Defer optional extras before sacrificing a verified, complete journey.
6. **Minimum LOVABLE, never a skeleton.** Zero placeholders / stubs / TODOs / "polish
   later." A rough version tests burnt pizza, not pizza. Design the intended emotion.
7. **De-risk before "done":** value, usability, feasibility, viability.
8. **Taste gate (§D) before shipping.**

## B) The "It" Factor — first 5 seconds (apply to EVERY build)

- **One focal point** per hero; viewport-scale headline (`clamp()` ~3–5rem); extreme
  whitespace (sections 120–200px apart). Headline names the real value, never vague
  aspiration.
- **Type as craft:** fluid `clamp()` scale (rem-anchored), a variable font with
  `font-optical-sizing: auto`, ONE bespoke-feeling display face (never stock Inter
  alone), `text-wrap: balance` on headings / `pretty` on body, `max-inline-size: 65ch`.
- **Color & depth:** 2–3 hues max (mono base + one accent doing the work); OKLCH tokens
  with lightness pinned per role; layered shadows sharing ONE light source; a 3–5%
  SVG-noise overlay on gradients/dark surfaces to kill banding (see [[text-contrast]],
  [[image-quality]]).
- **Local performance targets** at the 75th percentile by device class include LCP ≤2.0s, CLS ≤0.05; dimension-matched skeletons
  (never spinners) for 300ms–1s waits; one purposeful entry/text-reveal via
  `@starting-style` + View Transitions — not effects-for-effects.

## C) The "Wow" Factor — sustained delight (apply to EVERY build)

- Acknowledge actions within 100ms. Announce status changes accessibly. Offer undo for reversible changes and confirm destructive actions.
- Guard repeat submissions on the server. Restore controls after recoverable errors and show how to retry.
- **Motion, earned:** 150–200ms ease-out; springs for drag/gesture; tasteful stagger;
  `transform`/`opacity` only; pause offscreen loops; prefer native CSS scroll-driven +
  View Transitions (0 KB) over JS. No animation-for-its-own-sake.
- **Every state designed:** empty states orient + offer one easy next action; errors
  give cause + ID + Retry/Learn-more; distinguish loading / empty / unauth / 5xx.
- **Keyboard-first:** ⌘K palette; arrows navigate; focus discipline.
- **AI-native:** stream tokens, optimistic echo, skeleton before first token, render
  answers as widgets not walls of text; per-feature kill-switch.
- Measure INP ≤200ms at the 75th percentile and aim for ≤100ms. Avoid layout shifts with tabular numerals.
- Respect reduced motion by disabling nonessential animation. Preserve feedback with static state changes.
- Keep keyboard focus visible with an outline in forced colors, where box shadows may disappear. Give every icon button an accessible name.

## D) Taste Gate (run before declaring done)

- Does the first screen deliver the "it" factor with ZERO interaction?
- Is every state built (no blank/placeholder/TODO), and does deeper interaction reward
  with "wow"?
- Would a top studio ship this unchanged? Would a discerning user screenshot & share it?
- Any "no" → it is not done. Fix it, re-run the gate. Quality is a choice made at every
  step, not a final pass.

## Composes with

- [[predictive-completeness]] (the 80% arc) · [[supreme-polish]] (final-mile craft) ·
  [[extra-mile]] + [[proactive-improvements]] (unasked value) ·
  [[auto-integrate-recs]] (ship, don't defer) · [[competitor-research]] (beat the
  best by ≥15%) · [[website-build-doctrine]] (phase sequence). This rule is the
  FLOOR beneath all of them: it fires even when the prompt is one careless line.

## Sources

- [Web Vitals](https://web.dev/articles/vitals) explains field measurement. Stricter targets above are local goals.
- Check [forced colors](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/forced-colors) and [motion preferences](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html).
- Use [Shape Up](https://basecamp.com/shapeup/1.2-chapter-03) to bound optional work.
