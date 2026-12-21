## Purpose

Avoid retrieving or transmitting quarantined global credentials during Cloudflare setup and administration.

## ADDED Requirements

### Requirement: Only scoped tokens authorize requests

The zone hardener and Cloudflare stdio adapter SHALL require scoped Bearer authentication for live actions.

#### Scenario: Only a legacy credential exists

- **WHEN** a live operation lacks a scoped token
- **THEN** it fails before contacting the provider or invoking a mutating child

#### Scenario: Operator requests a preview

- **WHEN** the CLI receives an explicit dry run without credentials
- **THEN** it returns a local manifest and performs no requests

### Requirement: Setup respects quarantine

The checker and discovery utility SHALL avoid legacy credential lookups and use the scoped token name.

#### Scenario: Old key and email are present

- **WHEN** the scoped token is missing
- **THEN** the key pair cannot satisfy the baseline or trigger a legacy secret lookup
