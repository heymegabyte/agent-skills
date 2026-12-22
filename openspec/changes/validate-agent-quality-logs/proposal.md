## Why

Synthetic records reproduced a crash on a legal agent name, incorrect acceptance of string token counts and booleans, and emission of private record contents on parse errors.

## What Changes

Use a map for agent names. Validate record shape and count types, reject ambiguous command arguments and give line numbers without logging raw records. Keep the established output contract for valid data and avoid retaining raw prompts in aggregates.

## Impact

High priority for confidentiality and accurate recommendations. Verify with isolated synthetic inputs including malformed JSON, reserved names, invalid types, control characters, bounds and threshold cases. Never inspect actual run logs during testing.
