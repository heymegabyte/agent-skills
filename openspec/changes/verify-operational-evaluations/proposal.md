## Why

The controlled scenario harness can leak scratch directories and hash a later revision of its fixture inputs. The report contract permits a repeated scenario, false reviewer independence and stale evidence.

## What Changes

- Bind the report to the input snapshots used by each scenario and dispose of temporary checkouts.
- Check required observations and provider attribution, then require exact deterministic replay before accepting a submitted report.
- Keep the historical scenario and durability reports unchanged and exercise both.

## Impact

Changes apply to the offline task 10.1 evaluator, version 1 report schema and local tests. Task 10.2 continues to use its own durability suite.
