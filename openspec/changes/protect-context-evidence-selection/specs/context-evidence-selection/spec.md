## Purpose

Select one trusted evidence source and one intended profile before recovery or mutation.

## ADDED Requirements

### Requirement: Unambiguous context evidence

The local context tools SHALL reject ambiguous inputs before accessing stores, pruning runs or modifying a profile.

#### Scenario: Repeated selector

- **WHEN** a selection option is repeated or abbreviated
- **THEN** fail without writing output, recovery counts or profile changes

#### Scenario: Unavailable recovery store

- **WHEN** a selected store cannot be opened
- **THEN** withhold the requested bytes and keep private paths out of diagnostics

#### Scenario: Trusted recovery

- **WHEN** a host binds an RTK reference to a private store
- **THEN** recover exact bytes independently of ambient Python startup modules and reject contradictory checkpoint entries

#### Scenario: Managed rollback

- **WHEN** the staged plugin disappears after activation
- **THEN** allow removal of only the exact managed declaration while preserving unrelated entries
