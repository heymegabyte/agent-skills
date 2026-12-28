## Purpose

Keep durable user preferences and product recommendations traceable to evidence at the appropriate scope.

## ADDED Requirements

### Requirement: Preserve authority across bundled guidance

The skill and its submodules SHALL distinguish explicit feedback from inferred preferences and new grants.

#### Scenario: Silence after a suggestion

- **WHEN** no approval or confirmation arrives
- **THEN** no additional permission or durable preference follows from silence

#### Scenario: Scoped correction

- **WHEN** a confirmed project preference changes
- **THEN** the documented example demonstrates the exact project boundary and rejects a stale update

### Requirement: Evidence for design advice

Product guidance SHALL distinguish research observations, testable hypotheses and accessibility criteria.

#### Scenario: Billing choice

- **WHEN** users select a renewal interval
- **THEN** guidance requires disclosure and active choice without a preselected annual upgrade
