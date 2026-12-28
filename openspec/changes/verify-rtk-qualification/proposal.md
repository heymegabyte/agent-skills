## Why

- The ESLint probe can qualify contradictory warning totals or abort the report on unexpected JSON.
- TypeScript can qualify with a degraded presentation, an unrelated diagnostic or an emitted JavaScript file.

## What changes

- Require the expected fixture evidence in each optional probe and preserve sibling results on malformed ESLint output.
- Add offline controls for both probes. Keep CLI flags and the report schema stable.
