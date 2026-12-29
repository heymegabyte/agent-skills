## Purpose

Expose every reviewed capability exactly once in each project skill catalog while retaining its resources and portable identity.

## ADDED Requirements

### Requirement: Portable release coverage
The generator SHALL include each regular nested skill and each root release skill once across plugin manifests and project skill directories. It SHALL preserve unrelated files and reject duplicate slugs, linked canonical sources and output path redirection.

#### Scenario: New nested skill
- **WHEN** a new valid nested skill contains relative references and the catalog is refreshed
- **THEN** both generated project layouts resolve those links to the canonical resources and repeated generation is clean

#### Scenario: Alias and collision
- **WHEN** an existing directory alias names a canonical skill
- **THEN** it contributes no additional release entry
- **AND** a real duplicate name prevents emission

#### Scenario: Managed host refresh
- **WHEN** a managed host refreshes a checkout with a release manifest
- **THEN** every listed root and nested skill is available through a missing link or retained owner override
- **AND** invalid entries and collisions stop the refresh before links are written
