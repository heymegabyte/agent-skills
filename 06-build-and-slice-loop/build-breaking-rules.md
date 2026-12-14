---
name: "06 build-breaking build+slice loop rules"
description: "Build a homepage-first sequence from approved sources. Check each slice against browser evidence and record its results in a local log."
metadata:
  version: "2.0.0"
  updated: "2026-12-14"
  effort: "high"
  context: "fork"
license: "Rutgers"
compatibility:
  claude-code: ">=2.0.0"
  agentskills: ">=1.0.0"
---

# Build and verify one slice at a time

## 1. Record the starting point

- For new sites, start from the approved `template.projectsites.dev` revision. For updates, preserve the existing project and record its baseline.
- Record the commit, or the approved object key and verified digest for an R2 export. Confirm the archive includes the sources needed for this change.
- Check the shell, icons, offline behavior, styles, route metadata and structured data against the brief. Identify missing integrations before relying on them.
- Verify analytics, forms and transactional email separately. A copied configuration cannot establish live service readiness.

## 2. Start at the homepage

- Record the template and brand pass under `/`. Complete the hero, navigation, footer and primary action, then the remaining homepage sections.
- Open `/` in a fresh browser and follow the primary action. Check its final destination and visible result before expanding to secondary routes.
- Build the approved route list in priority order. Keep each slice independently testable and compare its ID with the plan.

## 3. Remove unfinished content

- Review visible text, accessible names, image fallbacks and destinations for sample identities, filler, unfinished calls to action and broken media.
- Search for lorem ipsum, example domains, TODO markers and empty panels. Inspect each result in context so quoted examples remain accurate.
- Run `validate-banned-slop.mjs` on the build and inspect rendered copy separately, including loading, empty and failure states.

## 4. Capture visual evidence

- Exercise controls and run accessibility checks before capturing the slice at 375×667 and 1280×720.
- Follow the [visual inspection loop](../07-quality-and-verification/visual-inspection-loop.md) for six-size route review and independent homepage, hero and brand review.
- Attach the release, route, state, dimensions, screenshot digest, reviewer and findings. Recheck fixes with fresh captures.
- Require at least 9/10 from every required reviewer. Missing evidence and unresolved defects block release even after repeated attempts.

## 5. Use time estimates to investigate delays

- Start with ten minutes for homepage work, five per secondary route and three for polish. At 80% check what remains.
- At the estimate, record delays and update the plan. Keep required scope intact and record authorization for any scope change.

## 6. Verify each candidate

- Build locally. Run `validate-assets.mjs` and `validate-internal-links.mjs` on the emitted directory.
- Test navigation and interaction across all six route sizes. Fix broken links, console errors, unexpected redirects and missing content before proceeding.
- Keep the previous passing revision available. Publish the complete authorized release through the project workflow and repeat the journey on the running revision.

## 7. Trace claims to evidence

- Connect each factual section to approved research, corpus, media and brand records. Verify numbers, dates and quotations against the exact passage.
- Run `validate-citations.mjs` on the build. Inspect support and attribution manually, including claims outside the static HTML.
- Run `validate-typography.mjs` on the directory containing `_brand.json` and `dist/`. Confirm loaded fonts and actual role assignments in the browser.

## 8. Record completed slices

From the catalog root run `node 15-site-generation/validate-slice-log.mjs <build-dir>`. Store `_slice_log.json` outside public assets.

```json
[
  {
    "slice_id": 0,
    "route": "/",
    "role": "homepage",
    "started_at": "2026-01-05T09:00:00.000Z",
    "ended_at": "2026-01-05T09:02:00.000Z",
    "duration_ms": 120000,
    "files_changed": ["src/Home.tsx"],
    "visual_score": 9,
    "console_errors": [],
    "broken_links": [],
    "scope_cuts": [],
    "cite_count": 1,
    "recommendations_emitted": []
  }
]
```

- Use unique nonnegative integer or nonblank string IDs, local route paths, nonblank roles and UTC timestamps with milliseconds. Duration must equal elapsed time.
- List changed paths, approved cuts and recommendations as strings. Record the lowest required visual score, empty error lists and a nonnegative integer citation count.
- Compare the log with the plan, review receipts, approval records and traces. The command checks recorded values only. A missing planned slice still blocks release.
