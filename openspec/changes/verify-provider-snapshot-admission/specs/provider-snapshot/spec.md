## Purpose

Bind provider selection to the supplied status evidence.

## ADDED Requirements

### Requirement: Respect observed provider availability

A pipeline with a capability snapshot SHALL require positive, consistent intake evidence for each conference provider and each assigned architect.

#### Scenario: Contradictory status

- **WHEN** a provider reports availability and failed authentication
- **THEN** that provider receives zero slots and cannot compile changes

#### Scenario: Native Antigravity status

- **WHEN** the only Antigravity observation is a successful `agy` status
- **THEN** it satisfies Antigravity availability alone and grants no Gemini slots

#### Scenario: Additional assignment

- **WHEN** a callback replaces a denied status before a follow-up assignment
- **THEN** the original denial prevents worker launch
