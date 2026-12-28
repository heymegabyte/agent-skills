## Purpose

Select relevant skills and their dependencies within budget using the request, project and session. Preserve permissions and evidence when handing off work.

## ADDED Requirements

### Requirement: Attribute scheduled GitHub failures to observed requests

The Paperclip procedure SHALL require bounded company-specific evidence before attributing a sync failure and fresh destination evidence before claiming recovery.

#### Scenario: A monitor repeats a failed checkpoint

- **WHEN** a wake reads an unchanged checkpoint and the plugin table contains no matching warnings
- **THEN** the operator checks the installed log destination and reports only scoped, observed requests separately from unknown failures

#### Scenario: A dedicated credential is rejected

- **WHEN** some requests have confirmed HTTP 401 responses
- **THEN** the operator preserves other failures as unknown, avoids inferring expiry or revocation, and verifies recovery without substituting a personal identity
