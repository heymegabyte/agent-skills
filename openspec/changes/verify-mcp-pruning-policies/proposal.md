## Why

The tool validator accepts contradictory allowlists and unchecked categories. Registry generation relies on this result. A reviewer can see a clean report even when the category lists omit a permitted operation or include an unrelated one.

## What Changes

- Validate the selected rule format, counts and complete category membership before accepting a policy.
- Verify each Square category against the handler routes in both checked-in servers.

## Impact

Static inspection, policy descriptions and regression checks change. Existing provider permissions and handler selection stay unchanged.
