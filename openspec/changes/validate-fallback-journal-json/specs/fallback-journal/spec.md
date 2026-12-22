## Purpose

Keep simultaneous publishers from losing or duplicating the first events in a new workspace journal.

## ADDED Requirements

### Requirement: Validate the final JSON object before appending

The publisher SHALL reject repeated field names and nonstandard numeric constants anywhere in the final entry.

#### Scenario: Ambiguous or invalid tail

- **WHEN** the last record repeats a decoded key or contains NaN, Infinity or negative Infinity
- **THEN** the publisher exits unsuccessfully without changing journal bytes or announcing a fallback

#### Scenario: Compatible historical event

- **WHEN** a private journal ends with an unambiguous JSON object containing a string banner
- **THEN** the publisher can append the new event without rewriting the previous bytes
