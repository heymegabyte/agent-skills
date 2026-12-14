# Make fail-mode reports reproducible

## Why

The CLI marked unresolved findings fixed and edited unrelated text. Unreadable files could count as clean. Fixing these high-priority reporting errors avoids false success and unintended edits during catalog checks.

## What Changes

- Validate arguments and the scan root. Keep optional absent source directories separate from failed scans.
- Parse TypeScript with the bundled Babel parser and preview only edits that can be applied to standalone calls.
- Recheck changes, preserve the existing exit code contract and allow pending output to flush.

## Impact

Only the validator and its isolated tests change. Projects using the CLI must review calls whose result is consumed. No dependency additions or live operations.
