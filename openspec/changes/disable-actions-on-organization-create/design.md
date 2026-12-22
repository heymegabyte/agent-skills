# Creation receipt and policy verification

**Architect:** Codex
**Architect Role:** assigned

## Ownership and boundaries

The fleet launcher loads the built hardened stdio snapshot. The curated boundary follows verify-mcp-entrypoints and the existing strict argument, rate, redirect and bounded response controls. Keep the 57-tool pruning policy unchanged. No shared forge or non-hardened behavior changes. Re-run the creation tests after any regeneration.

## Decision

Restrict to the exact organization, ignoring ASCII case. Require a 201 receipt with a positive safe numeric ID, expected name, owner login and full name. Recheck that repository by ID with matching identity, administrator permission and no archive or disable flag. Use only the original authorization for a fixed false payload and verify an exact 204, a 200 with boolean false and unchanged identity. A shared 30-second deadline bounds the sequence.

A missing or ambiguous receipt, denied update, timeout or stale readback ends the call. No second create, rollback deletion or token fallback. Before retrying, reconcile the requested name and immutable ID with an authorized operator and independently verify disabled Actions. Never repeat a successful create to recover a later failure.

## Release and rollback

Rebuild the reviewed server and verify the actual runner artifact separately before activation. Synthetic tests do not establish installed token permissions, real provider state, or deployment. Roll back the snapshot and rebuild to restore the previous handler. Leave disabled repositories untouched. Continue checking all other provisioning paths independently.
