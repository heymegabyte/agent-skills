## Purpose

Keep the live skill index current as directories move, even when filesystem notifications omit filenames or recursive watching is unavailable.

## ADDED Requirements

### Requirement: Gateway subscription continuity

The watcher SHALL reconcile unnamed notifications and keep fallback coverage current through directory changes. It SHALL report filesystem failures through the error callback and support idempotent shutdown.

#### Scenario: Missing filename

- **WHEN** a watch callback receives no filename
- **THEN** the next flush performs a full scan of the corpus

#### Scenario: Nonrecursive watch

- **WHEN** a real package directory appears or moves during fallback operation
- **THEN** later edits in the new tree reach the live index and obsolete subscriptions retire

#### Scenario: Unavailable root

- **WHEN** the root cannot be watched or listed
- **THEN** the watcher reports the failure and remains safe to close
