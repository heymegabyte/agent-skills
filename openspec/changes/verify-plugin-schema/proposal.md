# Verify the distributed Claude plugin profile

## Why

The repository accepts malformed authors, duplicated paths and bare component names. Its packaging code iterates both skills and output styles as arrays. A missing output list breaks packaging after schema validation succeeds.

## What Changes

- Align the repository schema with the release format consumed by the generators and packaging checks.
- Compare the existing custom license label to the repository license heading. Keep the terms and component paths unchanged.
- Exercise the shipped manifest, resolve the declared files and challenge the schema with malformed copies.

## Impact

The local profile deliberately covers the format used by this package. Future manifest fields require an explicit schema update. No installed plugin is modified.
