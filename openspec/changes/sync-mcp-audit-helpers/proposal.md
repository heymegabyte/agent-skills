## Why

The eight checked-in audit helpers predate the generator’s redaction and error handling fixes. They serialize raw inputs before protecting the tool outcome. The generator also reads arbitrary error names and treats resolved MCP failures as successes.

## What changes

- Generate the two helpers from shared template files and verify parity with all checked-in copies and their D1 migrations.
- Preserve handler outcomes when logging fails or stalls. Keep untrusted error details out of audit columns.
- Document explicit integration, coverage limits and verification.
