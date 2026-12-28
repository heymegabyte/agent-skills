## Purpose

Validate public business contact evidence in generated pages without disclosing private research.

## ADDED Requirements

### Requirement: Match public contact evidence

The validator SHALL reject partial public identities, malformed phone targets and conflicting recognizable map destinations.

#### Scenario: Similar address

- **WHEN** the expected street number only matches the end of a different number
- **THEN** the validator fails even if a matching phone is present

#### Scenario: Conflicting contact links

- **WHEN** a telephone subscriber is malformed or a recognizable map destination contradicts the profile
- **THEN** the validator fails without opening the link

### Requirement: Protect private research

The validator SHALL check explicit service-area profiles and prevent known private streets and copied research documents from passing the static gate.

#### Scenario: Encoded address

- **WHEN** a private street occurs in a page path, encoded link or escaped structured data
- **THEN** the check fails without printing the private value

#### Scenario: Published research

- **WHEN** the output directory contains a research document
- **THEN** the check fails even when the public page is valid
