## Purpose

Limit runner registration to approved repositories and verify online worker identities while preserving existing hook settings.

## ADDED Requirements

### Requirement: Limit runner authority

Registration SHALL require an explicit apply request and restrict the group to verified enabled repositories.

#### Scenario: Default invocation

- **WHEN** an operator requests a plan
- **THEN** the plan does not authenticate, fetch artifacts, change access or start services

#### Scenario: Invalid archive or worker

- **WHEN** local validation fails
- **THEN** no registration token or GitHub mutation is requested

### Requirement: Confirm runner outcomes

The installer SHALL verify the selected group and online worker identities before reporting success.

#### Scenario: Offline worker

- **WHEN** systemd reports an active service but GitHub has no matching online worker
- **THEN** the installer reports an unverified outcome without attempting duplicate registration

### Requirement: Preserve hook state

Safety inspection SHALL reject redirected or unreadable hook inputs and repair only known unsafe entries.

#### Scenario: Missing hook

- **WHEN** a referenced hook cannot be inspected
- **THEN** repair leaves that entry intact and reports the unresolved risk
