## Purpose

Confine cleanup to verified local session and backup entries.

## ADDED Requirements

### Requirement: Confine cleanup to verified local session and backup entries.

Cleanup SHALL reject redirected roots before mutation and apply age and size limits to whole sessions.

#### Scenario: a cleanup target redirects to protected data

- **WHEN** a cleanup target redirects to protected data
- **THEN** reject the operation before any deletion
