## Purpose

Validate portable paths and every projected policy receipt.

## ADDED Requirements

### Requirement: Validate portable paths and every projected policy receipt.

Package checks SHALL reject ambiguous member paths and verify all generated target receipts against the selected revision.

#### Scenario: a generated member uses a drive prefix, traversal or duplicate

- **WHEN** a generated member uses a drive prefix, traversal or duplicate
- **THEN** reject it before collecting package members
