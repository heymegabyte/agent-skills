## Why

Discovery listed 34 tools but no executable evaluation suites. Direct handler checks miss differences between a provider failure, a reviewable plan and a successful MCP reply.

## What Changes

- Exercise each advertised tool through a linked in-memory SDK client using separate core, SDK and provisioning fixtures.
- Compare every intercepted request and distinguish plans from failed provisioning. Align deletion previews and log pagination with their real routes.

## Impact

The ProjectSites server owns these fixtures. Its existing package test command runs them without a remote service or live Wrangler executable.
