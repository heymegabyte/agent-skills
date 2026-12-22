## Purpose

Keep shared engineering guidance usable in both interactive and unattended environments while respecting the actual scope of each action.

## ADDED Requirements

### Requirement: Evidence and authorization

The guidance SHALL separate observed behavior from authorization and guard the boundaries in its executable examples.

#### Scenario: Unattended status output

- **WHEN** the style helper is absent or writes human text to standard output
- **THEN** the example preserves machine output and cannot infer user consent

#### Scenario: Scoped application lookup

- **WHEN** an authenticated request reads a resource
- **THEN** lookup uses the authorized tenant, returns only permitted fields and preserves downstream failures

#### Scenario: Automated release checks

- **WHEN** automated checks pass
- **THEN** project protections and approval requirements still apply
