## Decisions

Track device and inode pairs only after skipping identical files. Reject a repeated replacement identity before creating directories or writing files. Report both paths and recommend a fresh directory. A single replacement still uses a sibling rename to preserve other names.

Use bigint filesystem statistics for source, preflight and final checks. Compare timestamps in nanoseconds. Convert only the masked permission bits to a number.

## Limits

The caller still owns the workspace and must exclude concurrent writers. Independent renames do not make a multi-file update atomic on an I/O error. No cleanup of older output is implied.
