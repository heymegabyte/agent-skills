---
last_reviewed: 2026-12-14
superseded_by: null
name: "ttfr-north-star"
priority: 2
pack: "core"
triggers:
  - "TTFR"
  - "time to first render"
  - "FCP"
  - "LCP"
  - "first contentful paint"
  - "performance"
  - "page load"
  - "cold cache"
  - "3G"
  - "CWV"
  - "core web vitals"
paths:
  - "src/web/**"
  - "apps/**"
  - "src/**/*.tsx"
  - "src/**/*.ts"
  - "public/**"
  - "vite.config.*"
  - "angular.json"
---

# TTFR (Time-to-First-Render) as North-Star UX Metric

For this project, TTFR means time from navigation start to [first contentful paint](https://web.dev/articles/fcp). Measure cold navigations and keep the run profile with every result.

## Project budgets

- FCP ≤ 1.2 s and LCP ≤ 2.0 s on the lab profile below.
- CLS ≤ 0.05. Review shifts during interactions as well as initial load.
- INP ≤ 100 ms for cinematic journeys and ≤ 200 ms as the absolute limit.
- Assess [field metrics](https://web.dev/articles/vitals) at the 75th percentile by device class. Report insufficient samples explicitly.

## What TTFR forces

1. Use SSR or SSG for the initial view. Load critical data before rendering and avoid client-side fetch waterfalls.
2. Inline up to 14 KB of critical CSS and defer noncritical styles. Measure render blocking after changes.
3. Set image dimensions and use AVIF or WebP. Prioritize the measured LCP image. Lazy-load offscreen images.
4. Subset fonts, use `font-display: swap` and preload only the critical weight when beneficial.
5. Limit initial compressed assets per route to 200 KB of JavaScript and 30 KB of CSS.

## Measuring on an independent runner

Use a source checkout with compatible pinned Lighthouse and chrome-launcher dependencies and Chrome available. Set `PROD_URL` to the approved public route. Use a separate history directory per project and retain successful records between revisions.

```bash
set -u
: "${PROD_URL:?Set PROD_URL to the route under review}"
STATUS=0
for WIDTH in 375 390 768 1024 1280 1920; do
  if node bin/validate-ttfr.mjs --ci --url="$PROD_URL" --breakpoint="$WIDTH"; then
    continue
  else
    CODE=$?
    if [ "$CODE" -gt "$STATUS" ]; then STATUS=$CODE; fi
  fi
done
exit "$STATUS"
```

- Capture stdout as NDJSON. Exit 1 indicates a budget failure or regression. Exit 2 indicates an unusable run or invalid invocation.
- The validator fails when either paint exceeds budget or increases by more than 5% from the last compatible passing record.
- The default history is `tools/ttfr/runs`. Match URL, width, profile and Lighthouse version. Keep comparable browser and host environments.
- The `devtools-3g-v1` profile uses 100 ms latency, 1536/750 kbps down/up, 6× CPU slowdown and storage reset.
- Widths 375 and 390 use mobile emulation. Wider runs use desktop emulation. Confirm device-specific issues on real hardware.
- A dry run checks dependencies only. A successful paint check leaves interaction latency, layout stability and overall performance score to separate checks.

## Lighthouse CI gate

Apply this assertion block to a full Lighthouse navigation report on an independent runner. The performance floor is 90. Record the collection settings with the report.

```json
{
  "ci": {
    "assert": {
      "assertions": {
        "categories:performance": ["error", { "minScore": 0.9 }],
        "first-contentful-paint": ["error", { "maxNumericValue": 1200 }],
        "largest-contentful-paint": ["error", { "maxNumericValue": 2000 }],
        "cumulative-layout-shift": ["error", { "maxNumericValue": 0.05 }]
      }
    }
  }
}
```

For [INP](https://web.dev/articles/inp), exercise real interactions and review field evidence. A navigation without qualifying interactions cannot establish INP. Use Playwright to reproduce slow journeys. If instrumenting with CDP, attach to the page that actually navigates.

## Anti-patterns

- Avoid initial `useEffect` fetch chains, late imports of critical content, render-blocking third-party scripts and multiple custom font families at first paint.
- Avoid decorative full-bleed hero video. A poster or first frame may become the LCP candidate. Confirm which element won in each trace.
- Prefer a sized still image with optional motion that respects reduced-motion preferences. If video is essential, measure both poster and playback.

## Preloading the LCP element

Use responsive preload when discovery is delayed. Keep the image and link candidates and sizing identical to avoid redundant downloads.

```html
<link rel="preload" as="image" href="/hero-960.avif" fetchpriority="high"
  imagesrcset="/hero-480.avif 480w, /hero-960.avif 960w, /hero-1920.avif 1920w"
  imagesizes="100vw">
<img src="/hero-960.avif" width="960" height="540" alt="" fetchpriority="high"
  srcset="/hero-480.avif 480w, /hero-960.avif 960w, /hero-1920.avif 1920w"
  sizes="100vw">
```

## Cross-links

- [[gorgeous-by-default]] and [[cinematic-ui-patterns]] cover motion and interaction budgets.
- [[frontend-stack]] and [[image-quality]] cover initial rendering and media delivery.
- [[quality-metrics]] and [[e2e-testing]] cover release evidence and user journeys.
