## Decisions

- Compare the consumer lockfile and package exports with the owner source. The inspected UI package exports the site engine and its slot type requires stage, dimensions and a skeleton.
- Remove the partial JSON and unverified catalog counts. Prefer builder output with explicit checks for bad identifiers and missing slots.
- Apply [WCAG 2.2](https://www.w3.org/TR/WCAG22/) by criterion. Require separate evidence for [field responsiveness](https://web.dev/articles/inp).
- Check [canonical signals](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) against actual responses and preserve valid error statuses.

## Verification

Check frontmatter, aliases, routing and generated descriptions. Compare the new guidance against the owner types and inspect each failure branch.
