## Why

- The old helper searches the entire document, overwrites matching body lines, misreads block YAML and writes to one fixed account.

## What Changes

- Preview updates by default, select source and target directories explicitly and require --apply for writes.
- Validate the complete batch before modifying files. Keep aliases intact and report broken links without logging values.
