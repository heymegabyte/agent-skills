## Purpose

Select relevant skills and their dependencies within budget using the request, project and session. Preserve permissions and evidence when handing off work.

## ADDED Requirements

### Requirement: Verify recovery and blocked disposition independently

The operating skill SHALL require direct evidence of a restored request, its effects and the authoritative issue status.

#### Scenario: The session changes during recovery
- **WHEN** a new successful run references a failed predecessor
- **THEN** trace the recovery action, wake and sole successor and confirm what survived before repeating work

#### Scenario: A reply says blocked but the issue is in progress
- **WHEN** the service has no corresponding blocker
- **THEN** keep the existing owner, withhold duplicate dispatch and require a permitted blocker transition with readback and a natural follow-up

#### Scenario: Packaging the current OAuth guidance
- **WHEN** the package includes the environment-specific OAuth rule reviewed on December 23, 2026
- **THEN** the platform policy check SHALL accept that exact date in valid YAML forms and reject stale or future dates
