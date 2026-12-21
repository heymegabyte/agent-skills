## Purpose

Prove that restored data matches independent expectations and meets recovery time and data loss limits before cutover.

## ADDED Requirements

### Requirement: Verify restored artifacts and recovery targets

The recovery example SHALL compare restored bytes against independent expectations and enforce data loss and elapsed time budgets before cutover.

#### Scenario: A file is silently changed

- **WHEN** restored bytes differ despite an unchanged length
- **THEN** verification fails
