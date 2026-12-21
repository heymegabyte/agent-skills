## Why

Bash accepts the plugin cache and OAuth helpers but the local Semgrep scan omitted parts of both. The cache helper ignored unknown arguments, counted failed removals and reported reclaimed space during preview. The OAuth probe accepted control characters in decoded client identifiers.

## What Changes

- Keep the cache command and directory scope. Reject malformed commands and linked cache roots. Preserve young and unrelated directories.
- Distinguish planned work from completed removal. Surface incomplete scans and failures.
- Simplify OAuth argument handling and reject invalid client identifiers before accepting redirect evidence.

## Capabilities

### New Capabilities

- `restore-bash-scan-coverage` covers local helper behavior and parser compatibility.

## Impact

The cleanup command uses the repository Python 3.9+ prerequisite. OAuth changes concern command parsing and first-redirect checks. Tests use disposable files and simulated responses.
