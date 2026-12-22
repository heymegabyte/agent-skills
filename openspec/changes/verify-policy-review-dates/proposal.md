## Why

The OAuth rule changed its review date in commit d370cefe. The scoped platform check still expects December 12, so the valid catalog and reordered-library test both fail. Matching anywhere in Markdown also lets an example supply a missing date or pack.

## What Changes

- Align the OAuth date with its reviewed December 21 revision.
- Verify the exact module-specific date and owner in leading metadata.
- Cover malformed, duplicated, future, stale and misplaced fields in isolated fixtures.

## Impact

Preserve existing rule contents and every other module pin. This change concerns policy declarations only.
