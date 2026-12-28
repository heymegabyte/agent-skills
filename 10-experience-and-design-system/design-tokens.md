---
name: "Design Tokens"
version: "1.3.0"
updated: "2026-12-22"
description: "Emdash brand tokens (#060610/#00E5FF/#50AAE3/#7C3AED). HSL scales 50-950, 4px spacing, 1.25 type scale, DTCG 2025.10 Community Group JSON format. CSS custom properties + TypeScript constants. Dark-first with light overrides."
---

# Design Tokens

Treat the theme.tools catalog as the source of truth. The corresponding packages are `@theme-tools/themes` and `@theme-tools/ui`. Author semantic roles once, resolve each theme and generate CSS and typed references together. These excerpts illustrate the contract.

## Color scale generation

- Keep approved 500 anchors exact. For new ramps use OKLCH with gamut checks and test actual contrast after rendering. Preserve legacy HSL steps 50–950 during migration when existing consumers rely on them.
- The 50–950 numbering and 4 px spacing are house conventions. An equal numerical step cannot guarantee equal perceived contrast. Check hover, selected, error and disabled states independently.
- In the [DTCG 2025.10 format](https://www.designtokens.org/tr/2025.10/format/), use structured color, dimension and duration values. Preserve aliases until resolving the theme. Verify circular and missing references fail the build.

```json
{
  "cyan": {
    "$type": "color",
    "$value": {
      "colorSpace": "srgb",
      "components": [0, 0.8980392156862745, 1],
      "hex": "#00e5ff"
    }
  },
  "action": { "$type": "color", "$value": "{cyan}" },
  "space": { "$type": "dimension", "$value": { "value": 4, "unit": "px" } },
  "motion": { "$type": "duration", "$value": { "value": 333, "unit": "ms" } }
}
```

## Token file for CSS custom properties

This sample retains HSL compatibility names. Persist an explicit theme on the root. For system mode resolve the preference before first paint using the shared app theme controller. Keep the server and hydration state consistent.

```css
/* src/styles/tokens.css */

/* === Color Tokens (Dark-First) === */
:root {
  color-scheme: dark;
  /* Brand primaries */
  --color-bg: #060610;
  --color-bg-secondary: #0a0a1a;
  --color-bg-tertiary: #121225;
  --color-bg-card: #0f0f1f;
  --color-bg-elevated: #1a1a35;

  /* Cyan scale (#00E5FF) */
  --color-cyan-50: hsl(187, 100%, 97%);
  --color-cyan-100: hsl(187, 100%, 94%);
  --color-cyan-200: hsl(187, 100%, 86%);
  --color-cyan-300: hsl(187, 100%, 76%);
  --color-cyan-400: hsl(187, 100%, 64%);
  --color-cyan-500: #00E5FF;
  --color-cyan-600: hsl(187, 100%, 40%);
  --color-cyan-700: hsl(187, 100%, 32%);
  --color-cyan-800: hsl(187, 100%, 24%);
  --color-cyan-900: hsl(187, 100%, 17%);
  --color-cyan-950: hsl(187, 100%, 10%);

  /* Blue scale (#50AAE3) */
  --color-blue-50: hsl(207, 70%, 97%);
  --color-blue-100: hsl(207, 70%, 94%);
  --color-blue-200: hsl(207, 70%, 86%);
  --color-blue-300: hsl(207, 70%, 76%);
  --color-blue-400: hsl(207, 70%, 64%);
  --color-blue-500: #50AAE3;
  --color-blue-600: hsl(207, 70%, 40%);
  --color-blue-700: hsl(207, 70%, 32%);
  --color-blue-800: hsl(207, 70%, 24%);
  --color-blue-900: hsl(207, 70%, 17%);
  --color-blue-950: hsl(207, 70%, 10%);

  /* Purple scale (#7C3AED) */
  --color-purple-50: hsl(263, 83%, 97%);
  --color-purple-100: hsl(263, 83%, 94%);
  --color-purple-200: hsl(263, 83%, 86%);
  --color-purple-300: hsl(263, 83%, 76%);
  --color-purple-400: hsl(263, 83%, 64%);
  --color-purple-500: #7C3AED;
  --color-purple-600: hsl(263, 83%, 40%);
  --color-purple-700: hsl(263, 83%, 32%);
  --color-purple-800: hsl(263, 83%, 24%);
  --color-purple-900: hsl(263, 83%, 17%);
  --color-purple-950: hsl(263, 83%, 10%);

  /* Text */
  --color-text: #f0f0f5;
  --color-text-secondary: #a0a0b5;
  --color-text-muted: #a0a0b5;

  /* Borders */
  --color-border: rgba(255, 255, 255, 0.06);
  --color-border-hover: rgba(255, 255, 255, 0.12);

  /* Semantic */
  --color-action: var(--color-cyan-500);
  --color-on-action: #060610;
  --color-focus: var(--color-cyan-500);
  --color-control-border: #a0a0b5;
  --color-action-hover: var(--color-cyan-400);
  --color-success: #22c55e;
  --color-warning: #eab308;
  --color-error: #ff8787;

  /* === Spacing (4px base) === */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;
  --space-12: 48px;
  --space-16: 64px;
  --space-24: 96px;
  --space-32: 128px;

  /* === Typography (modular scale 1.25 — major third) === */
  --text-xs: 0.75rem;     /* 12px */
  --text-sm: 0.875rem;    /* 14px */
  --text-base: 1rem;      /* 16px */
  --text-lg: 1.25rem;     /* 20px */
  --text-xl: 1.563rem;    /* 25px */
  --text-2xl: 1.953rem;   /* 31.25px */
  --text-3xl: 2.441rem;   /* 39px */
  --text-4xl: 3.052rem;   /* 48.8px */
  --text-hero: 3.815rem;  /* 61px */

  --leading-tight: 1.1;
  --leading-snug: 1.25;
  --leading-normal: 1.6;
  --leading-relaxed: 1.75;

  --tracking-tight: -0.02em;
  --tracking-normal: 0;
  --tracking-wide: 0.04em;
  --tracking-widest: 0.1em;

  /* === Shadows === */
  --shadow-xs: 0 1px 2px rgba(0, 0, 0, 0.3);
  --shadow-sm: 0 2px 4px rgba(0, 0, 0, 0.35);
  --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.4);
  --shadow-lg: 0 8px 32px rgba(0, 0, 0, 0.5);
  --shadow-xl: 0 16px 48px rgba(0, 0, 0, 0.6);
  --shadow-glow-cyan: 0 0 20px rgba(0, 229, 255, 0.15);
  --shadow-glow-purple: 0 0 20px rgba(124, 58, 237, 0.15);

  /* === Border Radius === */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-full: 9999px;

  /* === Transitions === */
  --duration-fast: 100ms;
  --duration-normal: 200ms;
  --duration-slow: 333ms;
  --ease-default: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-in: cubic-bezier(0.4, 0, 1, 1);
  --ease-out: cubic-bezier(0, 0, 0.2, 1);
}

/* === Light Theme Overrides === */
:root[data-theme="light"] {
  color-scheme: light;
  --color-action: #00576c;
  --color-action-hover: #003f54;
  --color-on-action: #f8f9fa;
  --color-focus: #00576c;
  --color-control-border: #57576c;
  --color-success: #12612d;
  --color-warning: #754600;
  --color-error: #a11930;
  --color-bg: #f8f9fa;
  --color-bg-secondary: #f0f1f3;
  --color-bg-tertiary: #e8e9eb;
  --color-bg-card: #ffffff;
  --color-bg-elevated: #ffffff;
  --color-text: #1a1a2e;
  --color-text-secondary: #4a4a6a;
  --color-text-muted: #57576c;
  --color-border: rgba(0, 0, 0, 0.08);
  --color-border-hover: rgba(0, 0, 0, 0.16);
  --shadow-xs: 0 1px 2px rgba(0, 0, 0, 0.05);
  --shadow-sm: 0 2px 4px rgba(0, 0, 0, 0.08);
  --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.1);
  --shadow-lg: 0 8px 32px rgba(0, 0, 0, 0.12);
  --shadow-xl: 0 16px 48px rgba(0, 0, 0, 0.15);
}
```

## Token file for TypeScript references

Generate typed CSS variable references so a theme switch updates existing elements. For non-CSS consumers use resolved values generated from the same token graph. Do not pass CSS variable strings to APIs expecting resolved numeric colors.

```typescript
export const colors = {
  bg: 'var(--color-bg)',
  bgCard: 'var(--color-bg-card)',
  text: 'var(--color-text)',
  textMuted: 'var(--color-text-muted)',
  action: 'var(--color-action)',
  actionHover: 'var(--color-action-hover)',
  success: 'var(--color-success)',
  warning: 'var(--color-warning)',
  error: 'var(--color-error)',
  controlBorder: 'var(--color-control-border)',
  onAction: 'var(--color-on-action)',
  focus: 'var(--color-focus)',
} as const;

export const spacing = { 1: 'var(--space-1)', 4: 'var(--space-4)', 6: 'var(--space-6)' } as const;
export const fontSize = { base: 'var(--text-base)', hero: 'var(--text-hero)' } as const;
export const radius = { md: 'var(--radius-md)', lg: 'var(--radius-lg)' } as const;

export type ColorToken = keyof typeof colors;
export type SpacingToken = keyof typeof spacing;
export type FontSizeToken = keyof typeof fontSize;
export type RadiusToken = keyof typeof radius;
```

## Usage

```css
.card {
  color: var(--color-text);
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-6);
  box-shadow: var(--shadow-md);
}
.primary-action {
  background: var(--color-action);
  color: var(--color-on-action);
  border: 1px solid var(--color-control-border);
}
.primary-action:not(:disabled):not([aria-disabled="true"]):hover { background: var(--color-action-hover); }
.primary-action:focus-visible { outline: 3px solid var(--color-focus); outline-offset: 2px; }
@media (forced-colors: active) {
  .primary-action { border-color: ButtonText; }
  .primary-action:focus-visible { outline-color: Highlight; }
}
```

Use a native button with `disabled` when unavailable. If discovery requires retaining focus, [aria-disabled](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-disabled) conveys state only. Guard every activation path, including keyboard and form submission. Explain why the action is unavailable and verify it causes no request.

## Conventions

- Use one owner for token names. Choose the fluid scale in the design guide or the 1.25 major-third scale above the base size here through theme configuration. Never load competing definitions for the same role.
- Distinguish decorative borders from essential controls. Verify [normal text](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) ≥4.5:1, large text and [essential non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) ≥3:1 in both themes. Check gradients, overlays, forced colors and focus against their actual surroundings.
- Confirm the computed style changes when switching themes without remounting. Verify anchors, light and dark aliases, token units, output parity and missing variables in the shared package tests.
