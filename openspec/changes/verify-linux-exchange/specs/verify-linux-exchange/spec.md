## Purpose

Support atomic checkout switching on qualified Linux hosts while preserving the identity of both participants.

## ADDED Requirements

### Requirement: Atomic exchange availability

The switch SHALL perform a single atomic exchange on supported Linux systems, including when libc lacks the wrapper.

#### Scenario: Missing libc wrapper

- **WHEN** Linux provides the syscall on a supported LP64 architecture
- **THEN** activation and rollback preserve the original checkout inode and restore it after a failed verification

#### Scenario: Unknown ABI

- **WHEN** no wrapper exists and the ABI is unknown
- **THEN** the command refuses before moving either checkout

### Requirement: Retained checkout identity

The switch SHALL refuse an unmanaged checkout alias and require private rollback and revision directories.

#### Scenario: Redirected checkout

- **WHEN** the active or saved checkout points to an unrelated location even at the correct revision
- **THEN** both checkouts remain in place

#### Scenario: Unused activation slot

- **WHEN** activation fails before the exchange or verification reverses it
- **THEN** discard only the new unused staging alias and leave all earlier slots intact
