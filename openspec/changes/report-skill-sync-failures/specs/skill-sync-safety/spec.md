## Purpose

Keep periodic refresh observable and preserve owner-controlled checkouts.

## ADDED Requirements

### Requirement: Report and guard skill updates

The timer command SHALL defer unsafe updates and signal operational failures without copying private diagnostics into its output.

#### Scenario: Checkout is detached or has edits

- **WHEN** no branch is attached or local edits exist
- **THEN** skip the remote update and report a deferral

#### Scenario: Fetch changes the local context

- **WHEN** the branch, revision or cleanliness changes during fetch
- **THEN** defer the merge

#### Scenario: Failed synchronization

- **WHEN** a required operation fails
- **THEN** return a nonzero exit code and record a bounded stage reason when storage permits
