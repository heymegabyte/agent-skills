## Purpose

Ensure the example derives release notes from the original committed messages.

## ADDED Requirements

### Requirement: Select the intended source range

The release example SHALL use the selected checkout and original commit objects when resolving the base, candidate and messages.

#### Scenario: A replacement changes a fix into a breaking change

- **WHEN** Git has a local replacement for the candidate
- **THEN** the draft still uses the original fix and suggests the patch increment

#### Scenario: A parent hook exports another repository

- **WHEN** the example runs in the intended checkout with a foreign Git directory
- **THEN** it reads the selected checkout and retains the original candidate identity
