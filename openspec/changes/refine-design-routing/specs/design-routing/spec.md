## Purpose

Route specific design requests to the relevant rules without triggering an unrelated website build or imposing file scopes.

## ADDED Requirements

### Requirement: Focused design rule selection

The catalog SHALL expose explicit pack and priority metadata and bounded trigger phrases for all fourteen reviewed rules while keeping unscoped native rules free of path declarations.

#### Scenario: User requests an inline editor

- **WHEN** a prompt requests inline editing
- **THEN** the trigger matcher selects the inline editing rule

#### Scenario: User inspects the logo registry

- **WHEN** a prompt requests only a logo registry inspection
- **THEN** the registry rule introduces no website build trigger

#### Scenario: User requests a site from the master template

- **WHEN** a prompt requests a master site template
- **THEN** the registry rule matches through its website build pack
