## Decision

Use Better Auth for new projects, retain verified Clerk integrations and separate SDK guidance from local stack policy. Use one SQLite Durable Object per policy and authenticated principal. A synchronous transaction bounds retained events by the configured count and measures the actual rolling interval. This trades more rows for exact retry timing. Keep retrieved content outside system instructions.

## Verification

Exercise the documented SQL on SQLite with a simulated clock and validate configuration, isolation, malformed inputs and untrusted retrieval. Verify references and the OpenSpec change. Live entitlement and provider-specific integration tests belong to the consuming deployment.
