## Why

The reconciler overwrote workspace files and could remove unrelated data or clear reported failures on a routine sync. Imports and ignored arguments also invoked the writer.

## What Changes

- Keep operator documents, existing catalog entries, permissions, timers, backups and database health under their owners.
- Forward CLI arguments and support a read-only preview. Return a failure when a requested configuration cannot be reconciled.

## Impact

No changes to live installations. Sync stops installing database cleanup scripts and invoking separate repository convergence. Previously installed host jobs remain independent.
