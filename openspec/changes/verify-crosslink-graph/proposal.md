## Why

The graph implements its own resolution logic, omits nested rules and loses score at nodes without outgoing links. Scores cannot be compared reliably when isolated rules disappear from the distribution.

## What changes

Reuse the parser and catalog from verify-crosslink-audit. Preserve repeated link occurrences as weights, redistribute dangling rank uniformly and keep the report advisory. Include deterministic tie ordering and true rule identities.

## Impact

Hub scores and isolated rule lists may change. The dashboard still consumes the same two arrays. Neither rankings nor isolation authorize deletion.
