## Verification

- Four new process tests failed before the fixes. Added controls for duplicated metadata and same-origin absolute links during review.
- Passed six public document tests and three site prompt tests. Fixtures include nested fallback pages, inert markup, malformed graphs, alternate attribute order, manifest-only routes, missing files and relative links.
- The scanner covers generated HTML and common character references. Use browser checks for malformed documents, full HTML parsing, rendered visibility and application routing.
