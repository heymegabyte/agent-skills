## Why

Malformed JSONC and named environments could pass with no checks. The TOML editor could write to an unrelated table and claim D1 placement had changed. The rule also conflates data placement with legal obligations.

## What Changes

- Parse supported formats and all environments with bundled parsers. Fail invalid invocations and inputs.
- Require recorded D1 jurisdiction by database ID. Check R2 binding declarations separately.
- Limit fixes to verified R2 edits. Correct the operational rule and implementation guide.

## Impact

The CLI retains explicit project opt-out. D1 projects need a local inventory. This offline check neither queries providers nor verifies legal compliance.
