## Purpose

Detect inconsistent build inputs and unexpected distribution files before accepting a generated MCP server. Verify lock metadata separately from compilation and byte comparisons.

## ADDED Requirements

### Requirement: Locked registry artifacts

The checker SHALL require a registry record consistent with the package installation path, version and integrity format for every dependency of these builds.

#### Scenario: Wrong archive

- **WHEN** a dependency resolves to another package on the same registry
- **THEN** the offline check rejects the record before installation

### Requirement: Output parity

The checker SHALL compare both file lists and the bytes of the two expected Resend modules.

#### Scenario: Unexpected tracked output

- **WHEN** an additional file appears only in the tracked distribution
- **THEN** build verification fails
