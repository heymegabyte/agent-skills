## Purpose

Require a complete homepage-first verification record for each slice and distinguish browser observations from static checks.

## ADDED Requirements

### Requirement: Verify completed homepage-first slices

The offline gate SHALL require a coherent homepage-first completion log. The verification guide SHALL distinguish static evidence from browser checks and preserve structured data.

#### Scenario: Reject incomplete evidence

- **WHEN** the log omits a required measurement or records unresolved errors
- **THEN** the command fails even when another slice scores highly.
