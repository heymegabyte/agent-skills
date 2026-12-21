## Purpose

Keep editorial previews faithful to approved article revisions, image evidence, citations and the originating desk.

## ADDED Requirements

### Requirement: Accurate editorial preview

Readback SHALL preserve owner evidence and omit unobserved image dimensions from search and social metadata.

#### Scenario: Approved document with unknown dimensions

- **WHEN** the owner did not record hero dimensions
- **THEN** the graph and Open Graph omit dimensions even if renderer defaults supplied them

#### Scenario: Ambiguous revision

- **WHEN** a timestamp lacks an offset or citation numbers collide
- **THEN** readback rejects the inconsistent article before rendering

#### Scenario: Approved article with figures and related reading

- **WHEN** the preview receives a figure description, source list and candidates from multiple desks
- **THEN** the preview retains the description and sources and limits related cards to the current desk
