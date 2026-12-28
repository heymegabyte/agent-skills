# Validate RTK diagnostic evidence

## Why

- A failed Git blob query can silently omit an entire manifest. Inherited Git variables can direct the doctor to a different source.
- Duplicate trust entries, disabled plugins and linked transcripts can yield misleading evidence. A named pipe can block a profile inspection.

## What Changes

- Distinguish an absent historical manifest from a failed read. Validate local Git provenance and bundle paths.
- Check profile and transcript evidence before reporting status. Reject blank paths and ambiguous filter entries.
- Keep the existing machine-readable states and the distinction between a configured declaration and observed execution.

## Impact

- High priority for maintainers using diagnostics as local gates. Rehearse with disposable profiles, Git fixtures and a pinned local executable.
