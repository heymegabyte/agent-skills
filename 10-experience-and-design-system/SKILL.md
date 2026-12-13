---
name: "experience-and-design-system"
description: "Use when designing a component system, page layout or theme. Specifies typography, OKLCH color, responsive spacing, design tokens and shared @theme.tools/ui components."
metadata:
  version: "2.3.0"
  updated: "2026-11-14"
  effort: "high"
  model: "opus"
license: "Rutgers"
compatibility:
  claude-code: ">=2.0.0"
  agentskills: ">=1.0.0"
submodules:
  - build-breaking-rules.md
  - cinematic-doctrine.md
  - design-tokens.md
priority: 3
pack: "design"
stage: stable
triggers:
  - "design"
  - "ui"
  - "components"
  - "theme"
paths:
  - "org:website_build"
---

# 10 — Experience and Design System

Build from the existing theme.tools catalog. The UI brand is `@theme.tools/ui`. The installed package names are `@theme-tools/ui` and `@theme-tools/themes`. Check actual package exports before importing. Keep application-specific composition in the consumer.

## CSS patterns

- Start with a clear primary action, readable copy and a consistent grid. Resolve competing emphasis through hierarchy and spacing before adding effects.
- Use shared radius, elevation and spacing roles. Let an interactive control remain recognizable without a shadow or hover. Keep line length, wrapping and labels usable in every supported language.

## Typography

- Use licensed Sora for body text, Space Grotesk for headings and JetBrains Mono for code. Self-host subset WOFF2 with measured fallback metrics. Check that all required scripts and weights render correctly.
- Start body text at 1rem with a 1.6 line height and reading width around 65ch. Use relative units for headings. Preserve semantic heading order independently of the visual scale.
- Use balanced wrapping for short headings and progressive enhancements for paragraphs. Check 200% text resizing, narrow viewports and text-spacing overrides. Confirm that fluid bounds do not suppress zoom.
- Keep a solid foreground for unsupported clipping, forced colors and print. If using decorative text gradients, verify every stop over the actual background and respect motion preferences.

```css
:root {
  --text-xs: clamp(0.75rem, 0.7rem + 0.25vw, 0.875rem);
  --text-sm: clamp(0.875rem, 0.8rem + 0.375vw, 1rem);
  --text-base: clamp(1rem, 0.9rem + 0.5vw, 1.125rem);
  --text-lg: clamp(1.125rem, 1rem + 0.625vw, 1.25rem);
  --text-xl: clamp(1.25rem, 1rem + 1.25vw, 1.5rem);
  --text-2xl: clamp(1.5rem, 1.1rem + 2vw, 2rem);
  --text-3xl: clamp(2rem, 1.5rem + 2.5vw, 3rem);
  --text-4xl: clamp(2.5rem, 1.5rem + 5vw, 4.5rem);
  --text-hero: clamp(3rem, 2rem + 5vw, 6rem);
}
```

## Color and themes

- Use [design-tokens.md](design-tokens.md) for semantic roles, light overrides and exact brand anchors. Keep cyan `#00E5FF` and blue `#50AAE3` on the dark `#060610` canvas with `#7C3AED` as an accent. Verify foreground roles independently.
- Match `color-scheme` to the active theme. Support explicit dark and light selections and a system mode that reacts to preference changes. Keep an explicit selection stable across reloads when storage is available.
- Author new ramps in OKLCH. Preserve fallbacks for unsupported color syntax. Verify rendered text, borders, focus and filled-action foregrounds across actual backgrounds. Mixing colors or changing lightness alone cannot certify contrast.
- Check normal text ≥4.5:1, large text ≥3:1 and essential non-text cues ≥3:1. Use the shared accessibility guidance in `07-quality-and-verification/accessibility-gate.md` for definitions and exceptions.

## CSS architecture

```css
@layer reset, base, tokens, components, utilities, overrides;
```

- Declare layer order before competing styles. Normal unlayered author declarations outrank layered normal rules. Important declarations reverse the layer priority. Inspect the compiled stylesheet when integrating utilities.
- Start with working base styles. Use size queries on a containing element for component layout. A container query changes descendants. Use `@scope` for bounded enhancements where supported.
- Use [feature queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@supports) and real browser tests for style and scroll-state queries, typed attributes, CSS conditions, anchor positioning, native select styling, intrinsic sizing and sibling-based delays. A supported declaration cannot prove a complete interaction works.
- Use `:has()` for visual state where appropriate. Keep validation messages and form behavior programmatically available. A popover is nonmodal. Provide keyboard behavior for menus and use a modal dialog where other interaction must be blocked.

## DTCG design tokens

- Target the [2025.10 format](https://www.designtokens.org/tr/2025.10/format/). The Design Tokens Community Group publishes this specification. Check format, color and resolver support in each tool.
- Use `.tokens.json` for token inputs. A token has `$value` and an explicit or inherited type where required. Preserve descriptions, deprecation notes and namespaced extensions.
- Use structured values for colors, dimensions and durations. Keep names free of periods and braces and reserve leading dollar signs for specification properties. Distinguish whole-token references such as `{base.color}` from JSON Pointer references.
- Resolve groups, aliases, root tokens and context overrides deterministically. Fail on cycles and unresolved targets. Verify CSS and TypeScript outputs against the same source.

## Design documentation

- Record visual intent, semantics, typography, spacing, elevation and component usage in `DESIGN.md`. Include the component import, props, variants, constraints, accessibility behavior, rendered examples and rationale.
- Capture concrete component states in [Storybook](https://storybook.js.org/docs/writing-stories). Use authorized [Figma MCP](https://developers.figma.com/docs/figma-mcp-server/) context when available. Reconcile design references against installed code.

### Shared components and live build presentation

- Reuse approved themes, components and typed section slots across OnePrompt and projectsites.dev. Render the cached preview shell first. Label stale or pending output accurately.
- Update the preview through its renderer in an isolated iframe. Keep the editor's React-managed DOM intact. Preserve focus through accepted changes and make motion optional. Use worker-side transforms only after profiling.
- Follow `rules/event-sourced-build-progress.md` for event ordering and reconnect behavior and `06-build-and-slice-loop/SKILL.md` for completion.

## Layout

- Use reading, standard and wide containers around 720, 1140 and 1400 CSS pixels. Share gutters from [cinematic-doctrine.md](cinematic-doctrine.md). Fit the component to its available width.
- Compose hero, proof, features, demo, testimonials, pricing, FAQ and conversion sections only where they serve actual content. Give the visitor one clear next step.
- Keep visual order consistent with reading and keyboard order. Avoid dense packing that reorders focusable cards. Promote an anchor card only when two columns fit.

```css
.feature-region { container-type: inline-size; }
.feature-grid {
  display: grid;
  gap: clamp(0.75rem, 2cqi, 1.5rem);
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
}
.feature-grid > * { min-inline-size: 0; overflow-wrap: anywhere; }
@container (min-width: 32rem) {
  .feature-grid > .featured { grid-column: span 2; }
}
```

## Components

- Use card surfaces and subtle borders for grouping. For controls use a visible boundary, explicit labels, a tested foreground and clear selected, unavailable, pending and failure states.
- Keep sticky navigation readable on an opaque background. Treat blur and decorative grain as optional. Inspect paint cost and contrast while scrolling and under high contrast settings.
- Load expensive charts, tables and editors on demand. Reserve space, announce loading and expose a retry action on failure. Document all applicable interaction states.

## Route-shell continuity (BUILD-BREAKING)

- Before adding a blog, docs area, dashboard, marketing route, microsite, or sub-application, inventory the production site shell: logo asset and variant, wordmark, primary navigation labels/order/destinations, header behavior, footer, tokens, and responsive/mobile treatment.
- Every first-party route on the same domain MUST reuse that established shell by default. The same logo file, wordmark, primary nav information architecture, header height/behavior, and core tokens are required; a framework boundary (React island, Vite sub-app, static page, docs renderer) is not a reason to invent a second brand shell.
- Use the repository’s shared shell/component when one exists. If framework boundaries prevent direct reuse, expose a canonical cross-framework component or a thin adapter from `@theme.tools/*`; do not substitute a text-only brand, omit the logo, rename primary destinations, or create a visually unrelated navbar.
- A deliberately different shell requires explicit user approval and documented rationale. Silence is not approval.
- Verification gate: on every changed route, assert the canonical logo source resolves, nav labels/order and destinations match the established shell, current-page state is present, mobile and keyboard behavior work, and screenshots at desktop/mobile show recognizable shell parity.

## Interaction

- Use native controls and accessible names. Aim for 44 × 44 CSS pixels on primary actions. Check the WCAG 2.2 AA 24 × 24 minimum with its documented exceptions, drag alternatives and accessible authentication.
- Preserve native focus when custom styling is unavailable. `:focus-visible` follows browser heuristics. Check the ring against both themes, forced colors, rounded corners and clipping ancestors.
- Account for sticky headers and footers with scroll padding on the actual scroll container. Verify tabbing in both directions. AA requires that author content does not entirely obscure the focused component. The house goal is complete visibility with a 3px contrasting outline and 2px offset. Focus Appearance 2.4.13 is AAA.

### Four interaction states

Check resting, hover, focus-visible and pressed states. Test focus while hovered and while activating a control. Assert the intended action, programmatic state, visible feedback and focus location. An arbitrary pixel count cannot establish usability.

### Underline sweep

Keep a persistent underline for running text. Reserve the animated single line for short, already recognizable navigation labels. Use one underline strategy per element and check the final cascade and forced colors.

```css
.prose a { text-decoration: underline; text-underline-offset: 0.16em; }
.prose a:is(:hover, :focus-visible) { text-decoration-thickness: 0.14em; }
.nav-label { position: relative; display: inline-block; text-decoration: none; }
.nav-label::after {
  content: "";
  position: absolute;
  inset-inline: 0;
  inset-block-end: 0;
  height: 2px;
  background: currentColor;
  transform: scaleX(0);
  pointer-events: none;
}
.nav-label:is(:hover, :focus-visible, [aria-current="page"])::after { transform: scaleX(1); }
@media (prefers-reduced-motion: no-preference) {
  .nav-label::after { transition: transform 180ms ease-out; }
}
@media (forced-colors: active) {
  .nav-label { text-decoration: underline; }
  .nav-label::after { display: none; }
}
```

## See submodules

Read [design-tokens.md](design-tokens.md), [build-breaking-rules.md](build-breaking-rules.md) and [cinematic-doctrine.md](cinematic-doctrine.md). Keep one owner per change when applying the dispatch contract below.

## Multi-Swarm Parallelization & OpenCode (DeepSeek) Offload Mandate

- **Domain Swarm Directive**: Have `claude`/`gemini` lock the OKLCH token palette (`#060610` canvas, `#00E5FF` accent) and 16-state interaction contracts, then fan out component state matrices, Storybook stories, and `@theme.tools/ui` thin-shell bindings across parallel `opencode` (DeepSeek) swarms.
- **Whole-change dispatch**. Apply `rules/openspec-change-ownership.md` and `rules/agent-provider-policy.md`. Assign each OpenSpec change one owner through verification. Route suitable bounded changes to OpenCode with DeepSeek through LiteLLM.
- **Architecture and verification**: Route material decisions through `rules/evidence-gated-autonomous-orchestration.md`. Its conference and risk gates govern provider selection and independence.
- **Reuse review**: Review reuse during implementation under `control-plane/RUNTIME.md`. Capture cited proposals for application code in `theme.tools`, host configuration in `install.doctor`, and agent guidance in `agent-skills`. Submit authorized findings to same-run OpenSpec admission.
- **Concurrent End-of-Prompt Delivery Closure**: Run documentation/comment reconciliation and bounded `theme.tools`, `install.doctor`, and `agent-skills` extraction reviews concurrently with proportional tests and release preparation. After reconciling those changes and generated outputs, revalidate the exact final tree. Commit only that tested tree, push it normally to `main`, promote it through the approved production rail, and run production smoke plus critical E2E verification. Fail closed without mutating production when authority, credentials, spending permission, review, recovery, validation, or provenance gates are missing; record the exact blocker instead.

## Theme.tools ecosystem contract (required)

Before implementation, load `rules/theme-tools-skill-integration.md` from the agent-skills repository and the entry for this skill in `config/theme-tools-skill-map.json`. Apply catalog-first reuse, upstream contribution, thin-consumer adoption, UI-first theme.tools implementation and test-driven verification, and `@theme.tools/telemetry` routing proportionally to this task.

- **DeepSeek-first parallel dispatch** At intake and after each dependency clears, dispatch independent OpenSpec changes concurrently whenever doing so reduces time to verified delivery. Delegate suitable whole OpenSpec changes to OpenCode with DeepSeek through LiteLLM when it meets the acceptance bar and improves throughput. Use Codex, Gemini, or Claude for work that benefits materially from premium capability or independent review, and record concrete reasons for premium routing or limited dispatch. Scale worker count to ready work, isolation, and approved capacity.
