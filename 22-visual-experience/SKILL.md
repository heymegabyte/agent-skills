---
name: "visual-experience"
description: "Use when reviewing a page for visual quality, responsive composition or interaction states. Checks brand tokens, typography, images, motion and accessible contrast."
triggers:
  - "design review"
  - "ui review"
  - "visual"
  - "motion review"
  - "theme review"
priority: 2
pack: "design"
stage: stable
---

# Visual & Experience — every app's UI must be gorgeous

**Paperclip and LiteLLM.** Every Paperclip task, including each child and routine run, must link to one or more OpenSpec items. Put each `[openspec:<repo>:<change>#<task>]` on its own description line. Verify the checkbox in `openspec/changes/<change>/tasks.md` before creation, dispatch and closure. Repair missing links before work and read back the issue. For LiteLLM, use the assigned workload key and shared budget. Keep local-only data off remote classifiers and fallbacks.

<!-- budget: ~1600 -->

Review the primary journey across screen sizes and motion preferences to find where visual choices hide content or impede interaction.

## The bar

- Use black and cyan, legible annotations and cited evidence. Tie one memorable composition to the primary task.
- If two elements compete, clarify hierarchy. Give dense content room to breathe.
- Compare before and after at matching viewports. Record what changed and how the user benefits.

## Cinematic floor

- Choose a strong hero composition. Use video or particles only where they serve the concept.
- Enhance eligible transitions progressively. Keep navigation and controls usable without animation.
- Depth: layered surfaces, gradient meshes, glass + subtle grain.
- Span anchor cards only where two columns fit. Preserve reading and focus order.

## Canvas hero layer (nebula/particle recipe)

- Cap `devicePixelRatio` at 2 and scale particle count with available area.
- Draw a static frame under `prefers-reduced-motion: reduce`. Keep essential content outside the canvas.
- Recheck on visibility, intersection, motion preference and pause changes. Cancel the pending frame on stop or unmount. Schedule at most one frame.

```js
export function shouldAnimate({ visible, onScreen, reduced, paused }) {
  return visible && onScreen && !reduced && !paused;
}
```

## Brand (exact, non-inferable)

- Dark-first. `#060610` bg (never `#000`) · `#00E5FF` cyan (primary CTA) · `#50AAE3` blue (secondary) · `#7C3AED`/`#8B5CF6` purple. Text `#f0f0f5` (never `#fff`).
- Self-host licensed WOFF2 for Space Grotesk headings, Sora body and JetBrains Mono code.
- Test fluid type, wrapping, zoom and 65ch reading measure. Use shared radius roles.

## Motion

- Purposeful, brand-locked; scroll-driven + View Transitions; always honor `prefers-reduced-motion` with a full non-animated path.
- Render content before enhancing it. Gate CSS scroll effects with `@supports (animation-timeline: view())` and `prefers-reduced-motion: no-preference`. A JS fallback must also respect reduced motion and stop when the preference changes.
- Keep native cursor feedback. Ensure `@starting-style` entrances and view transitions never prevent focus or hide content if unsupported.
- Provide a pause or stop control for persistent automatic motion alongside content. Do not resume a user-paused effect when a hidden tab becomes visible.
- For kinetic type, verify `background-clip: text` support and full contrast throughout the movement. Keep a solid fallback.

## Logo (non-negotiable)

- Preserve the approved shell and wordmark. On regular screens use `69px` height with auto width where the lockup fits. Scale down for narrow screens and zoom. Test against every hero frame.

## Imagery

- Real, high-quality, relevant images — never gray placeholder boxes. Logos ship with alpha (no opaque box). Use meaningful alt text for informative images and empty alt for decorative images. Describe the action for image-only controls.

## Visual accessibility (WCAG 2.2 AA)

- Contrast ≥4.5:1 normal text and ≥3:1 large text and essential UI cues. Check every background and state. House targets include a 24 × 24 CSS pixel hit area, a fully visible 3px ring with ≥3:1 contrast and a forced-colors fallback. See the accessibility gate in `~/.agentskills/07-quality-and-verification/accessibility-gate.md` for normative levels and exceptions.
- Check default, hover, focus-visible and active states individually and in combination, with native cursor feedback.
- Check axe-core at 375/390/768/1024/1280/1920 CSS px. Resolve violations and review incomplete results. Test keyboard, zoom, forced colors, persisted theme and system changes manually.

## Immutable-asset cache-busting (mandate)

- Hash immutable filenames and update all references together, including preload, Early Hints and service worker manifests.
- Test a returning visitor across releases. Retain assets for old clients. Revalidate mutable entry points. Verify the CDN cache key before relying on query versions.

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Domain Swarm Directive**: Enforce 16-state OKLCH visual completeness and styled pill/chip rendering (`string[]` never comma-joined) across all views in parallel using `opencode` (DeepSeek) UI shards verified by `gemini`/`claude` visual QA.
- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.

## Theme.tools ecosystem contract (required)

For product or host work, follow `rules/theme-tools-skill-integration.md`. Compose `src/site.json` with theme.tools and json-render.dev. Share reusable code in theme.tools and system bootstrap in install.doctor.

Before implementation, load `rules/theme-tools-skill-integration.md` from the agent-skills repository and the entry for this skill in `config/theme-tools-skill-map.json`. Apply catalog-first reuse, upstream contribution, thin-consumer adoption, UI-first theme.tools implementation and test-driven verification, and `@theme.tools/telemetry` routing proportionally to this task.

- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.
