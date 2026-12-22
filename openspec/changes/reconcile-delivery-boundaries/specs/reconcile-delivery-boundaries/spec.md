## Purpose

Keep delivery autonomous within the user's actual authority while maintaining evidence for completion across concurrent projects.

## ADDED Requirements

### Requirement: Scoped execution

Delivery rules SHALL preserve the user's current scope and distinguish implementation, permission and evidence.

#### Scenario: User stops an active goal

- **WHEN** the user explicitly stops work
- **THEN** stop dispatch, reconcile active work safely and preserve pending effects without silently restarting

#### Scenario: Delivery lacks authority

- **WHEN** publication requires new permission
- **THEN** retain a verified checkpoint, continue independent authorized work and leave the dependent outcome open

#### Scenario: User selects suggestions

- **WHEN** a user excludes an item from a selection
- **THEN** honor this exclusion at the stated scope and verify all selected outcomes
