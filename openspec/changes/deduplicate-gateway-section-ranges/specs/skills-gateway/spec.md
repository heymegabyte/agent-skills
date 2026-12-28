## Purpose

Let clients find and retrieve skills, references and sections without losing Markdown content or mixing revisions across pages.

## ADDED Requirements

### Requirement: Nonduplicating section requests

The gateway SHALL include each selected source range at most once per load while retaining distinct matches from separate branches.

#### Scenario: Overlapping titles

- **WHEN** a request includes a parent and its child in either order or repeats a title with different casing
- **THEN** keep the entire parent once and every matching child outside it once

#### Scenario: Mixed missing and found titles

- **WHEN** some requested titles are absent
- **THEN** report each missing title once and treat children included through a selected parent as found
