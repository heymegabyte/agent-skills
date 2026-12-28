## Why

Two of 1,600 concurrent fixture publications failed opening a new fallback journal.
The file lock starts only after opening the path. This can lose an operational warning.

## What Changes

- Serialize journal creation using the validated directory descriptor before opening the journal.
- Retain the existing file lock and all privacy, validation and durability checks.

## Impact

High priority for concurrent local publishers. Requires advisory locks on local directories.
No format, routing or caller changes. Verify lock ordering and concurrent banner persistence.
