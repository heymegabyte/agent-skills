## Purpose

Keep shared stack guidance actionable for new products, existing installations and release verification across client environments.

## ADDED Requirements

### Requirement: Consistent delivery choices

The stack rules SHALL distinguish legacy maintenance from new work and base deployment choices on verified runtime and package capabilities.

#### Scenario: Existing Angular package

- **WHEN** a project contains Angular dependencies
- **THEN** the rule permits scoped maintenance and directs new surfaces to the shared React stack without a second framework shell

#### Scenario: Generated site

- **WHEN** an agent prepares a generated site for release
- **THEN** the guidance requires compatible rendering, constraint verification, validated dependencies and authorized publication
