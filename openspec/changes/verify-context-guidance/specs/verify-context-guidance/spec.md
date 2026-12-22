## Purpose

Ensure agents can use bounded context without confusing provider-specific cache behavior, permissions or instruction discovery.

## ADDED Requirements

### Requirement: Measured cache accounting

The guidance SHALL separate writes, reads, ordinary input and output while identifying its pricing assumptions.

#### Scenario: Repeated stable input

- **WHEN** the example incurs a cold write followed by reads
- **THEN** the stated input saving equals the difference from serving the same input uncached

#### Scenario: Client changes

- **WHEN** a session changes harness or resumes after compaction
- **THEN** verify loaded instructions, permissions and worker state before relying on them
