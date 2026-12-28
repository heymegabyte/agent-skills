## Purpose

Select relevant skills and their dependencies within budget using the request, project and session. Preserve permissions and evidence when handing off work.

## ADDED Requirements

### Requirement: Local session history

The router SHALL only reuse valid and recent selections from the same canonical project and exact session.

#### Scenario: Concurrent tracking

- **WHEN** independent hooks track distinct skills for one session
- **THEN** the next route can read both selections after successful writes

#### Scenario: Unusable history

- **WHEN** a cache is invalid or idle for at least 24 hours
- **THEN** routing ignores it and the next track starts fresh
