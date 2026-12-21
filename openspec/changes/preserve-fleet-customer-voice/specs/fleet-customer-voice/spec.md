## Purpose

Preserve the source and revision of customer requests through delegation while applying current corrections and limiting excerpts to authorized recipients.

## ADDED Requirements

### Requirement: Preserve evidence across fleet delegation

Delegated work SHALL link authorized verbatim customer, CEO, and immediate parent excerpts with source IDs. Interpretations and changes to requirements SHALL be recorded separately from source text.

#### Scenario: A worker resumes with a revised requirement

- **WHEN** the resumed brief receives a newer authorized interpretation of a prior request
- **THEN** it preserves the earlier source and revision, links the newer decision, and uses only the current requirements within the worker's access scope

#### Scenario: Source access narrows at resume

- **WHEN** a run resumes with a pinned instruction revision but the new recipient lacks permission for an original excerpt
- **THEN** the handoff preserves the authorized lineage through a scoped reference or labeled redaction and withholds the protected text

#### Scenario: The CEO interpretation is superseded during a provider transfer

- **WHEN** an authorized customer correction conflicts with an earlier CEO interpretation and the replacement provider receives the handoff
- **THEN** the corrected requirement applies within scope, the original decision remains linked, and the new recipient sees only authorized text
