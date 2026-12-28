## Why

The health command includes launch arguments and full URLs in JSON. Both formats repeat command paths and hostnames. These fields can contain credentials and private infrastructure details. Control characters in names can forge rows in terminal output.

## What Changes

- Return only server name, type, status and a fixed diagnostic in each row.
- Preserve ordinary server names and escape unsafe display characters.
- Cover both formats with isolated synthetic fixtures.

## Capabilities

### New Capabilities

- `protect-mcp-health-reports` limits configuration data in health diagnostics.

## Impact

Consumers that read command, args or url from JSON must use the original configuration for those fields. No repository consumer needs them. Server names remain visible and must be safe to share.
