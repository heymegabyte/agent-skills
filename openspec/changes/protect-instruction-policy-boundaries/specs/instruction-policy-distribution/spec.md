## Purpose

Protect user-owned instructions when updating a policy shared across client configuration files.

## ADDED Requirements

### Requirement: Verify managed boundaries

A repair SHALL reject ambiguous marker pairs and foreign ownership before writing.

#### Scenario: Inline marker example

- **WHEN** a marker occurs inside a prose line or another incomplete marker exists
- **THEN** the tool rejects the replacement and preserves the file

#### Scenario: Different identity

- **WHEN** the digest matches but the installed policy identifier is different
- **THEN** the tool refuses to adopt the block

### Requirement: Preserve input bytes

The updater SHALL require valid UTF-8 and preserve the unmanaged prefix and suffix exactly.

#### Scenario: Invalid bytes before the block

- **WHEN** a client file contains undecodable bytes before a stale block
- **THEN** global repair fails for that file without changing it
