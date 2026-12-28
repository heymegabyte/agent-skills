## Purpose

Provide a machine-readable product draft that distinguishes empty collections and unresolved decisions from established evidence.

## ADDED Requirements

### Requirement: Stable draft collections

The template SHALL provide lists for repeatable entries and a map for stack overrides.

#### Scenario: Start with a blank draft

- **WHEN** a reader parses the unedited template
- **THEN** the reader can iterate competitors, paid tiers, assumptions, evidence IDs and open gaps without null handling

#### Scenario: Populate examples

- **WHEN** an author replaces the empty collections with the documented examples
- **THEN** the examples parse into structured entries with their described fields

### Requirement: Evidence before inference

The draft SHALL leave free tier availability undecided until confirmed and retain supporting evidence and open questions.

#### Scenario: Only a domain is known

- **WHEN** no pricing or organizational evidence is available
- **THEN** the free tier is null and the draft does not imply a confirmed product type
