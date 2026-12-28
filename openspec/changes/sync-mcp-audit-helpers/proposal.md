## Why

At `022e1e1b^`, the eight checked-in audit helpers predated the generator’s redaction and error handling fixes. They serialized raw inputs before protecting the tool outcome. The generator also read arbitrary error names and treated resolved MCP failures as successes.

## What changes

- Generate the two helpers from shared template files and verify parity with all checked-in copies and their D1 migrations.
- Preserve handler outcomes when logging fails or stalls. Keep untrusted error details out of audit columns.
- Document explicit integration, coverage limits and verification.
