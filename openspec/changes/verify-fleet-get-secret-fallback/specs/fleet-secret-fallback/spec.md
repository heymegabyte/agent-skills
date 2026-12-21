## Purpose

Preserve host ownership and provider priority while verifying that the fallback broker reads protected values only from validated file descriptors.

## ADDED Requirements

### Requirement: Isolated shared fallback contract verification
The shared suite SHALL verify the existing host fallback command using a temporary home, isolated executable path and synthetic provider only.

#### Scenario: Installer preserves host ownership
- **WHEN** installation finds a broker in PATH or a preexisting destination
- **THEN** the suite verifies the fallback does not take over that command or path

#### Scenario: Standalone lookup and presence
- **WHEN** no existing broker is available
- **THEN** the suite verifies the installed link, identifier checks, missing values, environment priority, both silent presence flags and protected owner overrides

#### Scenario: Provider isolation
- **WHEN** the synthetic provider returns a value, is unconfigured or rejects a request
- **THEN** the suite verifies provider priority, protected local fallback only when unconfigured, and denial without stale substitution or diagnostic disclosure on provider failure

### Requirement: Read owner-only sources through verified descriptors
The Python fallback SHALL open override configuration, explicitly selected files and implicit fallback values without following leaf symlinks or waiting on FIFO writers. It SHALL validate owner, regular file type and the existing owner-only permission mask on the same descriptor used to read, and close it on every exit.

#### Scenario: Unsafe source
- **WHEN** an entry is a symlink, dangling link, directory, FIFO or accessible by group or others
- **THEN** the command exits 3 without disclosing the value or resolving an alternate source

#### Scenario: Path changes after verification
- **WHEN** the path changes after descriptor validation
- **THEN** only data from the already verified file descriptor can be returned

#### Scenario: Optional and selected absence
- **WHEN** an optional file is absent or an explicitly selected source is missing
- **THEN** the broker preserves normal optional lookup and missing-value status 1, and fails closed with status 3 for missing explicit sources
