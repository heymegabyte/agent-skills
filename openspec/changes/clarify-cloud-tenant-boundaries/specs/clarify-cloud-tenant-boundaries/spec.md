## Purpose

Prevent integration setup and tenant routing guidance from crossing credential or data boundaries.

## ADDED Requirements

### Requirement: Scope credentials and tenant resources

The guides SHALL distinguish discovered tools from authenticated access and require tenant authorization before routing to tenant data.

#### Scenario: Missing credentials

- **WHEN** an integration lacks authentication
- **THEN** the guide directs readers to an approved credential source and preserves the blocked operation

#### Scenario: Unmapped tenant

- **WHEN** a tenant lacks a valid database mapping
- **THEN** the guide denies dispatch and requires verified provisioning
