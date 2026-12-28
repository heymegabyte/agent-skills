## Why

- A disabled Claude hook and malformed OpenCode plugin tuples can satisfy a required profile declaration.
- The prompt startup check accepts marker substrings in unrelated JSON fields. Deep JSON can abort the report.

## What changes

- Verify selected profile shapes and reject explicitly disabled declarations and ambiguous evidence.
- Require an exact rendered Codex input and reject empty requested checks. Preserve compatibility with the existing synthetic fixture.

## Impact

- Change only local doctor reporting. Use temporary fixtures without launching live clients, selecting credentials or changing managed configurations.
