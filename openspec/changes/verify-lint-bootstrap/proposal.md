## Why

Relative invocations resolve templates against the target. Existing scripts and configuration can be lost, repeated installs create needless backups and package manager failures still report success.

## What changes

Plan edits before writing. Preserve project choices by default, support deliberate replacement and make backups for changes. Respect lockfiles and declared package managers. Verify outcomes in temporary projects.

## Impact

No changes to installed user settings in this review. Project installs can select configuration-only mode. External tools remain an explicit operational dependency.
