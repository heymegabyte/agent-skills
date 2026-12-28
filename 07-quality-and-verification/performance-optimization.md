---
name: "Performance Optimization"
version: "2.1.0"
updated: "2026-12-14"
description: "Measure Core Web Vitals by cohort, verify route asset budgets and trace regressions through rendering, delivery and Worker execution."
always-load: false
---

# Performance optimization

## Establish the baseline

- Record the URL, release, dates, sample counts and device class. Keep phone and desktop cohorts separate. Compare the same journey, network and cache conditions in the lab.
- Run Lighthouse repeatedly with a pinned browser and profile. Use Playwright to reproduce navigation and interactions, including keyboard input. Save a trace and validate the actual outcome.
- Use field observations for the 75th percentile of LCP, INP and CLS. A Lighthouse navigation score cannot establish real interaction latency.
- Check whether CrUX covers the exact URL or only its origin. Report the source and window. Keep historical aggregates distinct from release-specific real user measurements.

## Field thresholds

| Metric | Good field ceiling | Project target |
| --- | ---: | ---: |
| LCP | 2500 ms | 2000 ms |
| INP | 200 ms | 100 ms |
| CLS | 0.1 | 0.05 |

Use the [web-vitals library](https://github.com/GoogleChrome/web-vitals) through the approved telemetry integration. Register observers once. Keep one finalized value per metric ID. A visit without an interaction can lack INP. Never fill that gap with zero.

## Route inventory

Use `_kernel/standards.md#budget` for shared budgets. This example counts 1000 bytes per KB. Include every distinct asset loaded on the defined route journey, including shared modules. Check each route independently.

- Sum gzip sizes of emitted JS up to 200 KB and CSS up to 50 KB. Use the same compressor settings between builds. Check all emitted JS chunks separately against the 250 KB per-chunk cap.
- Sum preloaded WOFF2 files up to 100 KB and selected images up to 500 KB. Cap each image at 200 KB and the hero at 150 KB. Use encoded file sizes.
- Reconcile the inventory with the browser waterfall. Treat hidden cross-origin sizes as unknown. Include cold and warm cache runs. Track total transferred page weight separately.

## Run the checks

Save as `performance.mjs`. Pass each metric's finalized samples and a positive minimum sample count chosen before collection. This local nearest-rank calculation requires all three metrics. Use the published percentile directly for a provider summary.

```js
export function assessField(samples, minimum) {
  if (!Number.isSafeInteger(minimum) || minimum < 1) throw Error('Invalid minimum');
  const p75 = {};
  let meetsTargets = true;
  for (const [key, ceiling, target] of [
    ['LCP', 2500, 2000], ['INP', 200, 100], ['CLS', 0.1, 0.05],
  ]) {
    const values = samples?.[key];
    if (!Array.isArray(values) || values.length < minimum ||
        [...values].some(x => !Number.isFinite(x) || x < 0)) throw Error('Invalid ' + key);
    const sorted = [...values].sort((a, b) => a - b);
    const value = sorted[Math.ceil(sorted.length * 0.75) - 1];
    if (value > ceiling) throw Error('Exceeded ' + key);
    p75[key] = value;
    if (value > target) meetsTargets = false;
  }
  return { p75, meetsTargets };
}

export function checkAssets(assets) {
  for (const [key, cap] of [
    ['js', 200000], ['css', 50000], ['fonts', 100000], ['images', 500000],
  ]) {
    const sizes = assets?.[key];
    if (!Array.isArray(sizes) || [...sizes].some(n => !Number.isSafeInteger(n) || n <= 0)) {
      throw Error('Invalid ' + key);
    }
    if (sizes.reduce((total, n) => total + n, 0) > cap) throw Error('Exceeded ' + key);
  }
  const { images, hero } = assets;
  if (images.some(n => n > 200000)) throw Error('Exceeded image');
  if (hero !== null) {
    if (!Number.isSafeInteger(hero) || hero < 0 || hero >= images.length) throw Error('Invalid hero');
    if (images[hero] > 150000) throw Error('Exceeded hero');
  }
  return true;
}
```

Pass `checkAssets({ js: [82000], css: [31000], fonts: [], images: [110000], hero: 0 })`. The hero is a zero-based image index or `null` when absent. Empty arrays indicate confirmed absence. The helper cannot detect an omitted asset. Inspect inventory completeness first.

## Diagnose the limiting phase

### Largest Contentful Paint

1. **First byte.** Inspect redirects, origin latency, edge cache eligibility and server rendering.
2. **Discovery.** Expose the likely hero in initial markup. Avoid lazy loading it. Reserve high fetch priority for the critical candidate. Consider a matching preload for a late-discovered background.
3. **Transfer.** Serve responsive sizes with AVIF or WebP and a compatible fallback. Compare actual encoded sizes and image quality. Lazy-load distant images.
4. **Rendering.** Inspect blocking styles, script work and hidden content. Inline only measured critical CSS when compatible with the application policy. Ensure remaining styles load.

### Interaction to Next Paint

1. **Input delay.** Split long tasks and yield between independent units. Defer nonessential initialization and third-party work.
2. **Processing.** Keep the handler small. Batch reads before writes and move measured CPU-heavy work to a Web Worker where practical.
3. **Presentation.** Reduce DOM updates. Test virtualized lists or `content-visibility: auto` with reserved intrinsic sizes. Recheck focus, scrolling and assistive technology.

### Cumulative Layout Shift

- Set image and video dimensions, reserve dynamic slots and inspect shifts during navigation and scrolling.
- Match fallback font metrics. Choose swap or optional based on readability and layout. Preload only essential WOFF2 files with matching URLs and cross-origin mode.

## Delivery and runtime

- With React, TanStack Router and Vite, split noncritical routes by dynamic import. Inspect production chunks and verify required CSS and side effects survive tree shaking.
- Preconnect only to necessary early origins. Measure the waterfall before adding hints or prefetching a likely navigation.
- Inspect negotiated content encoding and response headers. Cache fingerprinted public assets as immutable. Define HTML freshness and invalidation explicitly. Exclude private responses from shared caches.
- Check Wrangler dry-run upload size against current [Workers limits](https://developers.cloudflare.com/workers/platform/limits/). Worker code size is independent of browser bundles.
- Use Worker metrics for CPU and invocation failures. Compare the local 50 ms p99 CPU budget with the plan limit. Server-Timing durations can include I/O and cannot establish CPU use.

## Verify and hand off

Rerun the original journeys and asset checks, including a deliberately oversized fixture. Report the slow phase, before and after measurements, missing cohorts and remaining target misses. Keep telemetry, UI components and deployment changes in their owning projects.
