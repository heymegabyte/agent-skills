## Context

The stdio implementation advertises a subset of the provider API. Local discovery can establish the interface but cannot prove permissions or account availability.

## Decisions

- Compare the SDK discovery result with the pruning allowlist and verify the ordered names against the static catalog.
- Use an explicit process environment mapping, an absolute launch path and a reversible registration switch.
- Keep generated artifacts separate from the operator guide. Document regeneration as a candidate review.

## Verification

Use the checked-in source inspector, a disposable build, isolated discovery and offline checks of the upload arguments. Confirm the registration example parses without real credentials.
