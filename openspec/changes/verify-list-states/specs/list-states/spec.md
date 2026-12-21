## Purpose

Keep lists responsive during searches and saves by distinguishing load outcomes and ignoring stale requests.

## ADDED Requirements

### Requirement: Handle empty and loading states

The guide SHALL distinguish pending, failed, filtered and successful reads, ignore obsolete responses and guard duplicate saves.

#### Scenario: Later search finishes first

- **WHEN** an earlier search returns late
- **THEN** the current result remains visible
