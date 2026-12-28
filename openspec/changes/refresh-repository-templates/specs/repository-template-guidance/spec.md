## Purpose

Ensure copied templates preserve operator authority and accurately describe tested behavior.

## ADDED Requirements

### Requirement: Safe starter examples

The starter SHALL expose a locally verifiable health route and avoid assuming provisioned services.

#### Scenario: The operator starts without bindings

- **WHEN** the operator requests health using the sample entry point
- **THEN** the route returns a success response without calling a provider and unrecognized paths return 404

### Requirement: Evidence and authority

The templates SHALL distinguish proposed changes from actual verification and keep tool permissions client-specific.

#### Scenario: A skill is copied before customization

- **WHEN** an author begins with the default skill template
- **THEN** the template contains no blanket tool grants
