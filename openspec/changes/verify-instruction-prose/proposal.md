## Why

The instruction audit counts a terminal newline as an extra line and scans tilde fences as prose. A filler fragment in an unrelated word can fail CI, while a suppression example rendered as code can hide a real violation. Forced exits can truncate JSON.

## What changes

Preserve the standalone reporting contract and confidence levels. Use physical line boundaries, skip metadata and examples in language checks, recognize whole phrases and wait for output to drain. Add reproducible project fixtures for each boundary.

## Impact

Correctness takes priority because callers can use this tool as a blocking check. The change needs only Node and leaves the dashboard, installed rules and package metadata untouched.
