---
name: "motion-and-interaction-system"
description: "Use when designing animations, page transitions or interaction feedback. Covers CSS scroll timelines, View Transitions, state changes and reduced-motion alternatives."
metadata:
  version: "2.1.0"
  updated: "2026-05-03"
  effort: "medium"
  model: "sonnet"
license: "Rutgers"
compatibility: "Claude Code >=2.0.0, Agent Skills >=1.0.0"
submodules:
  - build-breaking-rules.md
priority: 3
pack: "design"
stage: beta
triggers:
  - "motion"
  - "animation"
  - "transition"
paths:
  - "org:website_build"
---

# 11 — Motion and Interaction System

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~2300 -->

Use shared motion primitives from the theme.tools UI catalog (package `@theme-tools/ui`). Begin with an operable, static interface. Add motion only when it serves a clear purpose.

## Motion serves one of three purposes

1. Feedback confirms a real action, including the difference between pending and saved.
2. Continuity preserves orientation during a change of route or state.
3. Delight reinforces the product identity without competing with the task.

## 3-Tier Hierarchy

- Functional feedback is immediate. Use 100–200 ms for a small visual response and show focus instantly.
- Use the shared 333 ms ease-out for coordinated changes. Keep individual entrance sequences, including delays, within the 600 ms house budget.
- Reserve one prominent effect for a page. Keep controls responsive and provide a visible pause or stop action for sustained automatic movement.

## Mandatory `prefers-reduced-motion`

Keep the resting state visible. Opt into nonessential movement only with [no preference](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion). A near-zero duration can leave a delay, transform or hidden fill state active.

```css
:root {
  --motion-duration: 333ms;
  --motion-ease: cubic-bezier(0.22, 1, 0.36, 1);
}
@media (prefers-reduced-motion: reduce) {
  html, .scroll-region { scroll-behavior: auto; }
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) { animation: none; }
}
```

Observe preference changes in JavaScript for video, canvas, smooth scrolling and Web Animations. Cancel pending callbacks on change or unmount. Keep manual pause in effect. Never depend on animation events to save data or enable controls.

## View Transitions API

- Prefer the router integration. Check motion preference and `document.startViewTransition`. Resolve the callback after the DOM commits. Handle failed updates via `updateCallbackDone`. Never repeat a navigation when motion is skipped.
- Cross-document transitions need opt-in on both eligible same-origin documents with `@view-transition { navigation: auto; }`. Test support separately.
- Give each participating rendered element a unique [transition name](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/view-transition-name) in each snapshot. Preserve history, scroll restoration, title and a meaningful focus destination with transitions disabled.

```css
@media (prefers-reduced-motion: no-preference) {
  ::view-transition-old(root), ::view-transition-new(root) {
    animation-duration: var(--motion-duration);
    animation-timing-function: var(--motion-ease);
  }
}
```

## Scroll-Driven Animations

Use `scroll(root block)` for document progress. The default `scroll()` uses the nearest scroll container. A `view()` timeline follows its subject through the scrollport. Set [animation-timeline](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/animation-timeline) after the shorthand, which resets it.

```css
@keyframes lift-accent {
  from { transform: translateY(0.5rem); }
  to { transform: none; }
}
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) and (animation-range: entry 0% entry 100%) {
    .reveal-accent {
      animation: lift-accent auto linear both;
      animation-timeline: view();
      animation-range: entry 0% entry 100%;
    }
  }
}
```

Apply this to decoration. Keep headings, forms, anchor targets and the largest contentful element immediately readable. Test nested scrollers and browsers without timeline support.

## `@starting-style` for inserted content

Keep the starting declaration after the final rule at equal specificity. The example enhances an inserted status message. Provide an existing live region for the actual announcement.

```css
.toast { opacity: 1; transform: none; }
@media (prefers-reduced-motion: no-preference) {
  .toast { transition: opacity 180ms ease-out, transform 180ms ease-out; }
  @starting-style {
    .toast { opacity: 0.7; transform: translateY(-0.25rem); }
  }
}
```

## Container scroll-state queries

A [scroll-state query](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Conditional_rules/Container_scroll-state_queries) styles a descendant. The sticky container itself needs a non-auto inset. Keep the base navigation legible without the enhancement.

```css
.nav {
  position: sticky;
  inset-block-start: 0;
  z-index: 2;
  container-type: scroll-state;
}
.nav-inner { background: var(--color-bg, #060610); }
@container scroll-state(stuck: top) {
  .nav-inner { box-shadow: 0 4px 12px rgb(0 0 0 / 40%); }
}
```

## Micro-interactions

- Show the selected, pending, saved and failed states in text or accessible semantics. Keep visual focus independent of hover and pressed states.
- Use optional short feedback on deliberate activation. Keep keyboard, touch and pointer outcomes equivalent. Haptics and audio are optional, user-controlled enhancements.
- Use determinate progress when measurable. For uncertain waits, show a status message and useful recovery controls.

## Stagger sequences

Use an animation delay for a keyframe animation. Cap the cumulative delay so late items remain responsive. Unsupported browsers show the final static state.

```css
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-delay: calc(sibling-index() * 1ms)) {
    .list-accent {
      animation: lift-accent var(--motion-duration) var(--motion-ease) backwards;
      animation-delay: min(160ms, calc((sibling-index() - 1) * 40ms));
    }
  }
}
```

## Performance constraints

- Favor opacity and transforms on hot paths. Inspect layout, paint and compositing with a trace before adding temporary `will-change`. Remove it after use.
- Target INP ≤100 ms for this experience. The [web performance threshold](https://web.dev/articles/inp) is ≤200 ms at the 75th percentile per device group. Measure real interactions separately from animation duration.

## Interaction polish

Test rest, hover with a capable pointer, visible keyboard focus and active press. Then verify selected, disabled, loading, error and success states where applicable. Assert the actual result, accessible state, visible focus and stable layout. Screenshot differences support review.

## Banned motion

Reject scroll hijacking, hidden content awaiting JS, blocking transitions, autoplay with sound and uncontrolled loops. Avoid flashes, including in reduced-motion mode. Add previous and next controls to swipe interfaces.

## See submodules

Read [build-breaking-rules.md](build-breaking-rules.md) for release checks. Apply the single-owner contract below across independently scoped changes.

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Domain Swarm Directive**: Standardize `0.333s` (`cubic-bezier(0.22, 1, 0.36, 1)`) choreography and reduced-motion fallbacks in shared `@theme.tools/ui` primitives, offloading per-route transition wiring and INP (`<=100ms`) regression specs to parallel `opencode` (DeepSeek) workers.
- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

Before implementation, load `rules/theme-tools-skill-integration.md` from the agent-skills repository and the entry for this skill in `config/theme-tools-skill-map.json`. Apply catalog-first reuse, upstream contribution, thin-consumer adoption, UI-first theme.tools implementation and test-driven verification, and `@theme.tools/telemetry` routing proportionally to this task.

- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.
