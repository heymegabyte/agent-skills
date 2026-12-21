## Purpose

Keep the budget audit aligned with the router’s selection of rules and skills eligible for every prompt.

## ADDED Requirements

### Requirement: Budget membership follows routing metadata

The audit SHALL count priority-one rules and root skills once and include higher numeric priorities with a literal wildcard in the eligible set.

#### Scenario: Scoped and universal patterns coexist

- **WHEN** a pattern begins with a wildcard or another list contains a standalone wildcard after a scoped entry
- **THEN** only the standalone wildcard grants universal path eligibility

#### Scenario: Incomplete catalog

- **WHEN** router discovery fails
- **THEN** the audit exits unsuccessfully without publishing partial totals

#### Scenario: Estimate exceeds the cap

- **WHEN** either estimated total exceeds its existing limit
- **THEN** the report is complete and only CI mode fails for the overage
