## Why

The stager hashes a mutable input and reads it again during extraction. Repeat checks load entire binaries into memory and miss directory permissions, special mode bits and hard links. A malformed Claude projection can fail with a traceback.

## What Changes

- Extract only from a private verified snapshot. Reject linked or nonregular archive inputs.
- Check repeat staging with bounded reads, private roots and safe legacy directory permissions.
- Require the pinned Claude hook layout for the RTK variant and report failures before printing binding paths.

## Capabilities

### New Capabilities

- `verify-context-stage-integrity` binds the verified bytes and permitted tree to each staged release.

## Impact

Local staging requires temporary space for one compressed snapshot and one expanded release. Existing valid pins and directory names stay unchanged. No profile activation is performed.
