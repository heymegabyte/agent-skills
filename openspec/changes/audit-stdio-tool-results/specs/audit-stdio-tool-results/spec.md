## Purpose

Require matching returned issue evidence and apply each status and optional comment in one statement.

## ADDED Requirements

### Requirement: Require matching returned issue evidence and apply each status and optional comment in one statement.

The implementation SHALL require matching returned issue evidence and apply each status and optional comment in one statement.

#### Scenario: a write returns only a command tag or an unrelated issue

- **WHEN** a write returns only a command tag or an unrelated issue
- **THEN** report a tool error without retrying or issuing a second write.
