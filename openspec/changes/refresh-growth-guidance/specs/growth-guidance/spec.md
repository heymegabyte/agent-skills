## Purpose

Provide verifiable publication, consent and monitoring guidance for customer-facing content.

## ADDED Requirements

### Requirement: Public inputs have limited authority

Examples SHALL separate public signup, subscriber preferences and authenticated campaign status changes.

#### Scenario: Caller supplies a list identifier

- **WHEN** the submitted signup contains an additional list field
- **THEN** validation rejects it before any subscription is attempted

### Requirement: Evidence must support claims

Guides SHALL verify route facts and distinguish configuration from observed delivery.

#### Scenario: A route has only one relevant structured entity

- **WHEN** the entity matches visible content and applicable project requirements
- **THEN** the guide requires no invented entities or extra scripts to meet a count
