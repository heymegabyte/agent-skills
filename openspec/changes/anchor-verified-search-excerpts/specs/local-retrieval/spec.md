## Purpose

Verify search hits against the checked-out revision and reject incomplete model output before using it for ranking or classification.

## ADDED Requirements

### Requirement: Preserve an exact literal in search excerpts

The query helper SHALL include the first matching requested literal in full when shortening source text.

#### Scenario: Earlier partial match

- **WHEN** a longer identifier or a case variant precedes the requested exact literal
- **THEN** the displayed excerpt includes the exact occurrence at the reported source coordinates

#### Scenario: Full window token

- **WHEN** the literal occupies the entire requested window
- **THEN** the excerpt contains the literal with no leading context
