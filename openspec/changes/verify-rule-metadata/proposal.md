## Why

The metadata audit scans 243 entries while discovery sees 247. The ad hoc parser changes names when YAML has comments, silently accepts duplicate fields and treats hidden Markdown as a summary. The existing JSON pipe truncated at 81,545 characters during local readback.

## What changes

Share one routing-aware scan across metadata, trigger and discoverability checks. Preserve the advisory categories, add diagnostics for malformed frontmatter, distinguish invalid invocation from a clean audit and verify complete pipe output. Align discovery with the intentionally empty trigger list in the historical rules index.

## Impact

Requires the existing Python 3 and PyYAML router dependencies. No rule content, routing assignments or external provider behavior changes. Existing dashboards retain the summary and finding envelope.
