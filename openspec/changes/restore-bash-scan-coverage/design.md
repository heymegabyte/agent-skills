## Context

The scanner reports partial parsing of adjacent arithmetic parentheses and a compact case arm. A successful syntax check does not prove coverage of these helpers.

## Decisions

- Keep the Bash entry point. Use isolated Python for portable timestamp comparisons and descriptor-based removal. Never traverse symlinks, including a linked plugin cache.
- Use the documented seven-day cutoff, count only completed actions and make preview output explicit. Stay within the two original directory levels.
- Keep OAuth verification limited to the first redirect. Client IDs containing decoded control characters or invalid UTF-8 cannot establish a usable authorization request.

## Verification

Reproduce in temporary projects, run Bash syntax and ShellCheck, then inspect Semgrep's JSON errors and scanned paths. Use synthetic clients and no real login or cleanup.
