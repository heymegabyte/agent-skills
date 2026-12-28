## Why

Swapping two task identifiers left every heading and identifier present. The planner accepted an improvement assigned to an unrelated task, allowing false coverage.

## What Changes

- Check requirement and scenario relationships for every checklist task.
- Verify admitted identifiers against their own requirement before writing or dispatching changes.
- Ignore fenced examples and reject incomplete mappings.

## Impact

Existing valid plans and frozen artifact metadata retain their format. Invalid plans must fix their task lines before execution.
