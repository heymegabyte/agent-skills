## Why

The checkout reports 27 missing budgets. A zero declared total gives maintainers no basis for reviewing context growth.

## What Changes

- Declare an initial measured allowance on every canonical skill and regenerate both Codex formats.
- Add optional local measurement to the existing report with explicit encoding and scope.
- Keep normal catalog checks and declaration reports independent of the optional tokenizer.

## Capabilities

### New Capabilities

- `measure-skill-token-budgets` compares checkout entry files with their declared allowances.

## Impact

The optional check uses Python tiktoken 0.12.0 and its o200k_base vocabulary. No API credential or inference request is needed.
