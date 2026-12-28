## Decisions

Keep the required server names independent of file discovery so deleting one file cannot remove its own requirement. Keep tool names in the policy and compare them with source. Preserve both existing selector formats without evaluating arbitrary patterns.

Reject unrecognized top-level keys so an unsupported deny rule or misspelled count cannot silently pass. Keep historical counts separate from the current inventory.

## Verification

Use isolated catalog fixtures for missing policies and rejected publication. Compare the eight real policies with offline tools/list results, live handler names from static inspection and unknown-tool handling. Never contact providers.
