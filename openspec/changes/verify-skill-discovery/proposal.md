## Why

The audit splits quoted phrases on commas and overlooks unnumbered skills that the router reads.
A malformed header can therefore produce a clean advisory report.

## What changes

- Reuse the repository router parser in a single Python process with the existing PyYAML dependency.
- Report malformed headers, repeated trigger phrases and absent introductions with offline regression tests.
- Preserve advisory defaults, grouped text, JSON fields and explicit CI gating.
