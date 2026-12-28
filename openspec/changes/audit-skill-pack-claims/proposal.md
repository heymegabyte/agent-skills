## Why

The advisory pack check silently ignores misspelled arguments. Its manifest glob also skips empty categories, so a partial or empty catalog can pass lint as a complete scan.

## What Changes

- Validate the invocation and resolve the actual checkout before collecting evidence.
- Compare numbered directories and pack-declared category names with readable local manifests before running the shared audit.
- Keep the existing human and JSON reports for completed scans. Reject incomplete scans without partial output.
