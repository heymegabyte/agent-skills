## Why

Three digest claims disagree with Git history. An independent editable checkout retains untracked inputs matching all three claims. The previous comparison could not distinguish presentation changes from different review decisions.

## What Changes

- Preserve small line edits relative to the validation candidate without copying the full trace.
- Verify the exact bytes against original claims and separately compare parsed data.
- Keep the original records, chronology warnings and historical Git differences intact.

## Capabilities

### New Capabilities

- `recover-historical-review-inputs` covers reproducible comparison of recovered review data.

## Impact

Only tests, a fixture and change documentation are affected. No deployment or retrospective approval follows from a checksum match.
