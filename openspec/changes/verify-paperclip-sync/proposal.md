## Why

The issue updater treated failed reads as an empty list and ignored its own deduplication logic. A stale list could overwrite human notes. A timestamp on a CLI response was mistaken for proof of creation.

## What Changes

- Reconcile one exact marker under the existing remote lock. Reload the canonical issue and retain human notes.
- Require unambiguous discovery and read back the selected issue before claiming delivery.
- Report dry runs, authorship declarations and task progress without implying live evidence.

## Impact

Only the OpenSpec issue bridge changes. Existing duplicate issues are reported and retained. No live migration is required.
