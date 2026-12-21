## Purpose

Trace release notes and version recommendations to exact commits, reserving ambiguous history for manual review.

## ADDED Requirements

### Requirement: Trace each release decision

The guide SHALL derive a draft from an explicit revision range, preserve full commit identities, classify each change once and block automatic decisions on ambiguous history.

#### Scenario: A scoped change breaks compatibility

- **WHEN** a feature includes a breaking header or footer
- **THEN** it appears once in the breaking group and takes major precedence for a stable API

#### Scenario: History needs review

- **WHEN** a merge or unfamiliar header appears in the range
- **THEN** its identity survives in the review list and no version is proposed
