# Verify MCP transport prerequisites

## Why

The CLI runs npx packages during inspection, treats bash as always available, loses sibling results on malformed URLs and exits successfully for failed JSON reports.

## What Changes

- Inspect executable files directly and describe the limited evidence from each check.
- Isolate malformed entries, validate the server map and preserve sorted results.
- Return a failure code for unknown or unreachable entries in either output mode.

## Impact

This high priority reporting fix affects the standalone health CLI. JSON callers should read stdout even on exit code 1. No new dependencies or live account checks are required.
