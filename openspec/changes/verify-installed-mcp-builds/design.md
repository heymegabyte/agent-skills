## Decisions

- Select a generated server by exact name from the validated registry. Use the existing shared lockfile and isolated TypeScript build.
- Compare regular files directly in the generated distribution. Reject missing, additional, linked and changed output. Never execute the installed candidate to verify its bytes.
- Exercise a freshly compiled GitHub search handler through the [MCP tool interface](https://modelcontextprotocol.io/specification/latest/server/tools) with fetch replaced before module import.
- Require a sanitized HTTP error and an explicit error flag. The test uses synthetic data, makes no provider requests and cannot prove account access.
- A rebuilt distribution affects future processes. Do not interrupt existing client sessions or transfer credentials between clients.

## Verification

Use separate temporary distributions for drift cases. Compare the local stale distribution before repair and repeat the comparison afterward. Test with both a mock failure and an authorized read-only search where available.
