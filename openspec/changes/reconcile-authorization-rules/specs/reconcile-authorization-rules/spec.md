## Purpose

Preserve user control over account actions and ongoing work when multiple clients share instructions.

## ADDED Requirements

### Requirement: Scoped authority

The shared rules SHALL distinguish local authentication from authorization for a specific action.

#### Scenario: Browser is signed in

- **WHEN** a dashboard is accessible
- **THEN** verify the account and authorized action before creating credentials or publishing

#### Scenario: Progress inquiry

- **WHEN** the user asks about stopping a long run
- **THEN** give a checkpoint and remaining scope without inferring a preference or approval
