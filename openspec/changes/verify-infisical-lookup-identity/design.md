# Provider confirmation

## Decision

Use a shared HTTPS origin parser for enrollment and lookup. Validate project, environment and folder before either transport. Check the direct response against the [Infisical v4 read contract](https://infisical.com/docs/api-reference/endpoints/secrets/read). Keep imported secret behavior intact because imported records may come from a different folder.

## Verification

Use isolated configuration files and synthetic HTTP and CLI doubles. Require no provider requests for invalid settings and no disclosure or local fallback after a provider error. Keep the existing file descriptor checks and provider priority. No live identity enrollment is required.
