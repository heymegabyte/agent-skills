## Why

Catalog tests exhausted temporary storage while copying an ignored dependency under `.opencode/node_modules`. The installed tree added 62 MB per fixture on the affected machine.

## What Changes

- Exclude installed dependency trees from recursive catalog fixture copies.
- Verify the exclusion with synthetic inputs that also exercise similarly named files.

## Capabilities

### New Capabilities

- `isolate-catalog-fixtures` covers repeatable catalog tests across clean and locally provisioned checkouts.

## Impact

Only the skill catalog test fixture changes. Generator inputs and user installations remain in place.
