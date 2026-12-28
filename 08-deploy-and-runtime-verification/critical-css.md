---
name: "Critical CSS Extraction"
version: "2.1.0"
updated: "2026-12-22"
description: "Measure initial styling, route CSS and font delivery in a React 19 and Vite application using SSG or streamed SSR."
---

# Critical CSS for React and Vite

Start with the shared components and tokens. Check the consumer manifest and resolved exports for `@theme-tools/ui` and `@theme-tools/themes`. Prove which stylesheet delays the first meaningful content before introducing an inline copy. Small cacheable stylesheets often suffice.

## Production baseline

1. Build the client with Vite. Keep [CSS code splitting](https://vite.dev/guide/features#css-code-splitting) enabled for application builds. Import shared CSS once and let the router load nonessential features separately.
2. For SSG, inspect final HTML after prerendering. For SSR, use the [client manifest](https://vite.dev/guide/backend-integration) to emit the entry stylesheet and CSS for its static import graph, once each, preserving cascade order.
3. For dynamically selected server routes, map rendered modules through the [SSR manifest](https://vite.dev/guide/ssr#generating-preload-directives) or the router's integration. Include styles for active route chunks in the initial head. Verify the emitted filenames and configured base path.
4. Keep essential styles in ordinary stylesheet links in the head. A preload downloads a file without applying it. Avoid print-media swaps and inline load handlers. Test before JavaScript starts and when a route chunk fails.

## Choosing critical rules

- Use a cold trace, the LCP element, the request waterfall and CSS coverage at mobile and desktop widths. Inspect light and dark themes, localized text, keyboard focus, visible error states and the first frame of streamed content.
- Extract only stable, necessary layout and theme rules. Keep interactive, responsive and late-rendered states available in the complete CSS. Preserve custom properties, cascade layers, media queries and font metrics.
- [Critters](https://github.com/GoogleChromeLabs/critters) is archived. DOM-based extraction tools such as [Beasties](https://github.com/made-in-common/beasties) match document selectors without measuring a browser viewport. Treat output as a candidate and check the real cascade.
- [Inlining increases HTML transfer](https://web.dev/articles/extract-critical-css). Avoid duplicating a large theme in every response. Retain the simpler build when measured results are neutral or worse.

## Optional inline style for a server-rendered route

Use Vite's [inline CSS import](https://vite.dev/guide/features#disabling-css-injection-into-the-page) in the server build. The CSS should be a trusted, self-contained build input with no unresolved imports, relative assets, user values or closing style tags. The example uses a small layout invariant.

```css
/* src/critical.css */
html { box-sizing: border-box; }
*, *::before, *::after { box-sizing: inherit; }
body { margin: 0; }
```

```tsx
// src/CriticalStyle.tsx
import initialCss from './critical.css?inline';

export function CriticalStyle({ nonce }: { nonce: string }) {
  return <style nonce={nonce} data-critical="shell">{initialCss}</style>;
}
```

- In a Hono Worker, supply a fresh response nonce from the existing CSP middleware to the server-rendered head and matching [style policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/style-src). Check the effective directive in each enforced policy. [`style-src-elem`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/style-src-elem) takes precedence for style elements, falling back to `style-src` and then `default-src`.
- React's [stream nonce](https://react.dev/reference/react-dom/server/renderToReadableStream) also covers generated scripts. Pass the style nonce explicitly. Keep header and document together through the edge and prevent shared cache reuse of nonce-bearing responses. Test a mismatched nonce with otherwise identical markup and verify the style is blocked.
- For static HTML, use the project's approved hash of the final inline bytes or retain external CSS. A nonce baked into a static file is unsuitable. Recalculate hashes after any transformation.
- Keep the style outside the hydrated application root when the server owns the head. For whole-document hydration, supply [matching initial output](https://react.dev/reference/react-dom/client/hydrateRoot). Preserve stylesheet order and avoid re-injecting the same CSS from the client.
- Integrate through the existing production build. Render routes, finalize styles and CSP, then generate the service worker precache revisions. Rewriting HTML or CSS afterward can invalidate content hashes and cached revisions.

## Load sequence

- Deliver HTML with the intended color scheme, layout dimensions and active route styles in the first head. Reserve geometry for media, fonts and asynchronous content.
- [Preload fonts selectively](https://web.dev/articles/optimize-webfont-loading). Match the exact URL, format, weight and CORS mode. Test fallback metrics and the final font swap. Use connection hints only for critical permitted cross-origin requests.
- Make the actual [LCP image](https://web.dev/articles/optimize-lcp) discoverable in initial markup. Avoid lazy loading it. Prioritize selectively and match responsive candidates if preloading. Lazy load offscreen images.

## Verification and targets

- Compare production builds at the same URLs, device profiles and network conditions. Capture at least three cold runs per profile and check repeat navigation. Save versioned reports, filmstrips, transfer bytes, font requests and the LCP breakdown.
- Check computed styles with JavaScript disabled and after hydration. Test deep links, lazy routes, long labels, reduced motion, focus rings, forced colors, both themes and delayed fonts. Reject unstyled flashes, hydration warnings, missing assets, duplicated requests and policy violations.
- Inspect Chrome's [render-blocking requests insight](https://developer.chrome.com/docs/lighthouse/performance/render-blocking-resources) in current reports. Audit IDs changed in Lighthouse 13. Confirm the evidence exists before interpreting a missing audit.
- [Core Web Vitals](https://web.dev/articles/vitals) at the 75th percentile by device class should meet LCP ≤2.5 s, CLS ≤0.1 and INP ≤200 ms. [FCP ≤1.8 s](https://web.dev/articles/fcp) is a supporting target. Measure interactions separately from navigation-only lab runs.
- Apply the release budgets in `15-site-generation/quality-gates.md`. Report measured deltas and missing field evidence. Do not promise a fixed speedup or infer performance from counting style tags.
