---
last_reviewed: 2026-06-29
superseded_by: null
name: "visualization-maps-diagrams-supervisor"
priority: 3
pack: "design"
triggers:
  - "chart"
  - "echarts"
  - "mermaid"
  - "map"
  - "graph"
paths:
  - "org:website_build"
---

# Visualization + Maps + Diagrams Supervisor

Identify the question, decision and source data before choosing a chart. Start with a readable summary and include an equivalent table or structured description.

## Tooling + when to use

- Compose from `@theme.tools/ui`. Consider ECharts or Unovis for dashboards, visx for custom charts and Cytoscape for interactive graphs.
- Consider MapLibre for geographic layers, H3 for hexagonal aggregation and PMTiles for tiled archives. Check licensing and access before caching data.
- Use Mermaid for generated diagrams and approved canvas tools for authored sketches. Review untrusted labels and disallow arbitrary active content.
- Defer optional rendering behind React.lazy and Suspense. Keep summaries available during loading and failures.

## Data and interpretation

- Label units, geography, time zone, date range, source and last update. Identify missing, stale, suppressed or estimated data separately from zero.
- Use direct labels, shapes or patterns alongside color. Explain unusual scales, aggregation and uncertainty.
- Synchronize filters, totals and textual alternatives. Verify the same tenant and role restrictions on queries, tooltips and exports.

## Interaction checks

- Provide keyboard and button alternatives for pan, zoom, selection and reset. Retain a searchable location list or equivalent relationships view.
- Keep labels readable on touch and focus. Honor `prefers-reduced-motion` and avoid forced camera movement.
- Test zoom, empty results, outliers, unavailable tiles and reduced bandwidth. Compare displayed values to the source fixture.
