## Purpose

Require evidence appropriate to the release surface and safe recovery when production checks fail.

## ADDED Requirements

### Requirement: Surface-specific evidence

The verification rule SHALL require current evidence for each acceptance criterion and separate production checks from local package and tool qualification.

#### Scenario: Site release

- **WHEN** a site is published
- **THEN** verify the running revision, real user outcomes and negative controls while holding the release lease

#### Scenario: Catalog maintenance

- **WHEN** the source has no deployed surface
- **THEN** check the final tree and consumers using repository commands without inventing a production deployment

### Requirement: Guarded recovery

The rule SHALL preserve production data and distinguish deployment regressions from failed probes.

#### Scenario: Incompatible prior release

- **WHEN** rollback would conflict with current storage or bindings
- **THEN** preserve evidence and data, contain the regression and require a compatible recovery path
