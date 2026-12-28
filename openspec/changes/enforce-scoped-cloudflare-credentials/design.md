## Decision

Use the documented Cloudflare Bearer scheme. Never resolve a global key, even as a fallback after denial. Reject missing credentials before requests. Only an explicit dry run can report successful local preview without a token.

## Isolation

Retain the local private token file convention and reject unsafe file types and permissions. Limit the hardening child environment to its runtime and scoped inputs. Keep presence checks distinct from permission validation.

## Evidence

Intercept provider calls in isolated child processes. Use synthetic names and values, record header comparisons as booleans and assert zero requests for missing credentials. Test both direct inventory checks and default reports. Check that the commented example matches every mode.
