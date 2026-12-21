## Why

The adapter appends an unpadded decimal discriminator to the millisecond timestamp. Two filename spellings with different trace IDs can currently produce duplicate counters for the same attempt.

## What Changes

- Reject noncanonical Codex attempt filenames before projecting counters.
- Verify direct projection, discovery, valid zero and malformed duplicate evidence.

## Capabilities

### New Capabilities

- `verify-graph-receipt-evidence` requires one canonical filename spelling per Codex attempt.

## Impact

Only local Codex graph receipt projection changes. Existing generated names and exported field names stay compatible.
