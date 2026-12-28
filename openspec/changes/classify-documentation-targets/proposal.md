## Why

Public documentation servers returned HEAD 404 for pages available through other clients.
The checker also treats sample hostnames and DOI placeholders as live targets. These issues
can lead to unnecessary edits and network requests.

## What Changes

- Confirm ambiguous HEAD failures through one bounded GET and retain the final HTTP result.
- Classify known examples before DNS and distinguish policy exclusions from untested URLs.
- Replace confirmed stale documentation references and verify the replacements.

## Impact

High priority for reliable documentation checks. The existing shell command and report fields
remain available. Test with simulated HTTP outcomes and selected public documentation only.
