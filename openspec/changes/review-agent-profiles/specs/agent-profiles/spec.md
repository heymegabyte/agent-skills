## Purpose

Resolve roles and aliases against installed skills while keeping model assignments and restrictions intact across clients.

## ADDED Requirements

### Requirement: Portable role discovery

Profiles SHALL resolve skill names from the installed catalog and keep aliases tied to the canonical profile.

#### Scenario: Missing or renamed skill

- **WHEN** a portable profile requests an unavailable skill
- **THEN** the catalog check identifies the profile and missing name

#### Scenario: Alias in model routing

- **WHEN** an agent has a filesystem alias
- **THEN** it resolves to the canonical profile and shares the same model

### Requirement: Preserve role boundaries

Tool restrictions SHALL use machine-readable names, and role prohibitions SHALL remain visible to clients that read the body.

#### Scenario: Verifier with a read-only mandate

- **WHEN** a verifier receives shared delivery instructions
- **THEN** it reports evidence without acquiring approval bypass or file editing permissions
