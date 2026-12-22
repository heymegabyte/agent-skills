## Decisions

Use the existing JSONC reader dependency and standalone validator in repository tests. Keep registry validation local to authoring because the portable CLI omits the machine registry. Permit omitted defaults and sites as the resolver does.

Keep the Stripe entrypoint byte-identical. Check schema and dispatch names against both historical intermediates before removal and retain recovery through Git. Ignore only the two generator suffixes under MCP server entrypoints.

## Verification

Exercise misspelled keys, invalid status values, unavailable verification targets and alias types. Compare registry lookup and manifest precedence in control plan fixtures. Verify tracked paths, ignore boundaries and the offline MCP surface before and after cleanup.
