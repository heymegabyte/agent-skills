## Why

Parallel pre-commit jobs can read files while formatters rewrite them. The Markdown command resolves an unpinned version despite a versioned repository lint gate.

## What changes

Order local formatting before validation and use the same Markdown version as the full lint gate. Keep the seven existing commands, Python fallback and autofix staging policy.
