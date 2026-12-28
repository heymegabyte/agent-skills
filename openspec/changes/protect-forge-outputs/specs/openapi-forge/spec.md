## Purpose

Generate consistent skill clients and tools from OpenAPI operations while preserving existing files and the outcomes of audited calls.

## ADDED Requirements

### Requirement: Protect existing output

The generator SHALL complete rendering and destination checks before modifying generated files.

#### Scenario: Existing changes

- **WHEN** a file differs and replacement was not requested
- **THEN** no generated file changes

#### Scenario: Explicit replacement

- **WHEN** the caller requests replacement
- **THEN** only planned regular files may change and linked destinations remain protected

### Requirement: Preserve tool outcomes when auditing

Generated audit wrappers SHALL screen arguments before recording a fingerprint and preserve the original handler outcome when serialization or storage fails.

#### Scenario: Unsupported audit value

- **WHEN** a tool accepts a value the audit serializer cannot represent
- **THEN** audit failure cannot replace a successful result or the original exception
