## Why

GitHub issue search returned an authentication error as ordinary tool content. A synthetic 401 reproduced the behavior in an older local distribution. The source already checks response status, but the existing build check tests fresh output and only compares tracked Resend files.

## What Changes

- Add an explicit installed distribution comparison for a selected generated MCP server.
- Exercise GitHub failure handling over stdio with a synthetic response and no credentials.
- Document the distinction between build parity, fresh process behavior and live authorization.

## Capabilities

### New Capabilities

- `verify-installed-mcp-builds` covers exact compiled file parity and safe error signaling.

## Impact

The new check reads installed files without executing or replacing them. Existing catalog and clean build commands keep their scope.
