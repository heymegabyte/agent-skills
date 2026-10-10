---
name: "Design Extraction (design.md)"
description: "Reverse-engineer any image / URL / Figma file into a machine-readable design.md (YAML token frontmatter + 8-section spec) + DTCG design-tokens.json, with confidence markers and a token-budget-safe capture method. The ingestion counterpart to design-tokens; powers competitor teardowns + brand cloning. Absorbed from uxKero/anydesign."
updated: "2026-10-10"
always-load: false
---

# Design Extraction (design.md)

`design-tokens` authors our system. This is the reverse: dissect a live design (a competitor, a reference, a Figma) into our token format. Feeds `competitive-analysis` (teardown a competitor's system) and site-rebuild work. Absorbed from uxKero/anydesign.

## The `design.md` contract

YAML frontmatter is the single source of token values; the body references `{group.name}`. A linter depends on exact section numbering.

```yaml
---
version: anydesign-1
name: Example
source: https://example.com
captured_at: 2026-10-10
description: | 2-3 sentences of brand atmosphere an agent reads before the rest.
colors: { primary: "#171717", surface: "#FFFFFF", text-primary: "#0A0A0A", text-muted: "#666", border: "#E5E5E5" }
typography:
  display: { fontFamily: Sora, fontSize: 48px, fontWeight: 600, letterSpacing: -0.02em }
  body:    { fontFamily: Space Grotesk, fontSize: 16px, fontWeight: 400, lineHeight: 1.5 }
spacing: { base: 4px, scale: [4,8,12,16,24,32,48,64] }
rounded: { sm: 6px, lg: 12px }
shadows: { card: "0 1px 2px rgba(0,0,0,0.04)" }
components:
  button-primary: { backgroundColor: "{colors.primary}", textColor: "{colors.surface}", rounded: "{rounded.sm}", padding: 10px 24px }
---
```

Fixed body headings: `## 1. Visual identity` (1.1 Surface / 1.2 Brand voice / **1.3 The "ONE brand thing"**) · `## 2. Design System` (2.1 Colors as `Token|Hex|Role|Where|Confidence` ≤12 rows / 2.2 Typography / 2.3 Spacing / 2.4 Radii / 2.5 Elevation / 2.6 Borders / 2.7 A11y quick-check) · `## 3. Components Inventory` (3.1 Generic — one `####` per frontmatter key / 3.2 Signature ≤3) · `## 4. Layout & Composition` · `## 5. Reconstruction Notes` (+ Confidence map) · `## 6. Do's & Don'ts` (5 each, each citing a token) · `## 7. Open Questions` · `## 8. Companion files`.

## Extraction method (per source)

1. Ask source + emphasis (default: "reconstruction + design system, standard depth").
2. **Capture** — *Image:* read exact hex, don't eyeball. *URL:* pull CSS custom-properties digest + computed styles of body/headings/buttons/inputs/cards at desktop+mobile (≤4 frames/viewport). *Figma:* metadata + variable-defs + per-node context (never the whole file) + a screenshot.
3. Analyze six layers in order: identity → system → components → layout → reconstruction → brand rules; run a contrast check.
4. Write in one pass; lint the numbering; **generate `design-tokens.json` with a script — never hand-write it.**
5. Deliver; don't close with "anything else?".

## Three techniques to steal

- **Token = a repeated named decision.** Seen once = a value; seen **3+** times = a token. Real values only (`#3B82F6`, `16px`), never "sky blue".
- **Confidence markers on every inference:** ✅ seen directly · ⚠️ grounded inference · ❓ speculation. Carry into the Reconstruction Notes confidence map.
- **Token-budget discipline** — *run scripts, never open their source* (a careless URL run measured 51 model calls / 209k tokens). Cap the CSS-var digest (~6000 chars), collapse numeric scales to one line, resolve `var()` aliases, hide framework plumbing (`--tw-*`). **Detect the framework by class signature** (`bg-blue-500`→Tailwind; `Mui*`→MUI) to skip the noise.

## `verify_design` — design drift auditor

Compare a saved `design-tokens.json` against the live URL: "is the spec still true?" This is the design-side analogue of `[[drift-detection]]` — run it on cloned/reference systems to catch upstream redesigns.

## When NOT to use

- Building greenfield from our own brand — use `design-tokens` (authoring), not extraction.
- When you only need a color or two — eyeballing one value isn't worth the capture pipeline.

## See

- `10-experience-and-design-system/design-tokens.md` (authoring counterpart) · `cinematic-doctrine.md` · `03-planning-and-research/competitive-analysis.md` (teardowns) · `[[drift-detection]]`.
- Source: [uxKero/anydesign](https://github.com/uxKero/anydesign).
