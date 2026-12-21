## Why

The historical usage inventory includes comment fragments and records a checkout by basename for two different organizations. The nested application re-exports seven agent-ui symbols missing from the historical package catalog.

## What Changes

- Provide an independent, read-only measurement of committed static imports and re-exports, including nested workspace roots.
- Verify origin ownership, report missing checkouts and retain the exact revisions used.
- Verify the seven reported agent-ui re-exports against the provider source barrel and declaration file.

## Impact

Historical inventory and its owning change remain intact. This measures source use only. Full package API coverage and runtime use require separate evidence.
