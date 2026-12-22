## Decisions

- Build output from an explicit field list. Matching known token prefixes would miss private paths and new credential formats.
- Use a fixed set of [Node system codes](https://nodejs.org/api/errors.html) for common TCP failures and a generic fallback.
- Keep server names as identifiers. Escape controls and line separators before rendering to prevent [forged log entries](https://cwe.mitre.org/data/definitions/117.html).
- Preserve transport checks and exit codes. A TCP listener or launcher cannot establish [MCP initialization](https://modelcontextprotocol.io/specification/latest/basic/lifecycle).

## Verification

Use a temporary home and stub sockets. Check the JSON keys, row count, status, both output streams and the absence of synthetic markers in each format. No production credentials are needed.
