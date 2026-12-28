## Why

A lost integration result can trigger a second merge. Failed preservation and blank source receipts also allow unsafe progress.

## What changes

Stop automatic retries once integration begins or recovery fails. Require nonblank source evidence and wait for process closure before recovery.
