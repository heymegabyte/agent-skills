---
last_reviewed: 2026-06-29
superseded_by: null
name: "proactive-improvements"
priority: 1
pack: "core"
triggers: []
paths:
  - "*"
---

# Proactive Improvements

Check the changed surface for clear defects and implement adjacent, authorized improvements with direct evidence of value.

## WHEN_TO_FIRE

- For a component, inspect focus, labels, contrast, small screens, state transitions and recovery. Use the shared design system.
- For routes, check navigation and access boundaries. Include only public, indexable pages in discovery files.
- For an artifact, review the final rendered output for legibility, broken references and brand consistency.
- After release, inspect the delivered headers, redirects and cache behavior. Apply corrections through the owning deployment path.

## WHAT_TO_DO_PROACTIVELY

- Prefer native semantic controls. Verify accessible names and keyboard navigation. Use modal behavior only when interaction outside the dialog is blocked.
- Keep the primary image discoverable and avoid lazy loading it. Defer offscreen media. Measure performance before adding preloads.
- Write distinct, descriptive titles and summaries. Align structured data with visible content. Search engines may choose different snippets.
- Validate untrusted input, enforce authorization on the server and keep sensitive content out of diagnostics.
- Use approved telemetry under the active consent policy. Check duplicate events and verify that telemetry failure leaves the user journey usable.
- Correct stale instructions and test the behavior that failed. Regenerate affected references from their canonical sources.

## WHEN_NOT_TO_FIRE

- Respect a review-only request, stop or exclusion. Avoid unrelated rewrites and new infrastructure without evidence and authority.
- Use the optional time budget in [[context-spillover]]. Keep required verification and committed outcomes in scope.
- Record a material unresolved dependency under [[auto-integrate-recs]] and continue independent work.
