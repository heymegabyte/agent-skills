## Why

The existing coverage command reports 20 of 55 agent profiles on Flash, classifies the quoted test-writer alias as wrong and reads examples outside frontmatter. The resolver can exit successfully with an empty model.

## What changes

- Use the shared PyYAML loader for profile selection, resolution and one-pass directory coverage.
- Retain the target table, model IDs, human output, JSON buckets and exit codes.
- Reject unknown aliases, malformed headers and ambiguous options. Keep the scope local and test with synthetic profiles.

## Impact

Accurate offline routing checks take priority over cost estimates. The existing Python 3 and PyYAML requirements also apply to local model selection. Provider requests and billing are outside this change.
