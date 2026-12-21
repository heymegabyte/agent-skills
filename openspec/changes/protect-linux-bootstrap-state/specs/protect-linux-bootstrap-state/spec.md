## Purpose

Verify the checkout before executing setup and isolate machine registration from unrelated changes.

## ADDED Requirements

### Requirement: Verify the checkout before executing setup and isolate machine registration from unrelated changes.

The implementation SHALL verify the checkout before executing setup and isolate machine registration from unrelated changes.

#### Scenario: the checkout contains uncommitted work

- **WHEN** the checkout contains uncommitted work
- **THEN** stop before invoking repository installers or committing files
