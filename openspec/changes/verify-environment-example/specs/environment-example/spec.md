## Purpose

Help contributors identify the settings each mode requires without enabling services or confusing internal clients with product credentials.

## ADDED Requirements

### Requirement: Environment example consistency

The environment reference SHALL provide distinct inert placeholders matching every named group in the local checker and identify product-only provider configuration separately.

#### Scenario: Fresh copy

- **WHEN** a contributor copies the example unchanged
- **THEN** it defines no active settings

#### Scenario: Mode lookup

- **WHEN** a contributor selects a supported mode
- **THEN** the baseline and observability groups plus that mode's additions match the checker

#### Scenario: Internal provider setup

- **WHEN** a contributor consults the internal setup guidance
- **THEN** it points to subscription CLIs and separates product API settings
