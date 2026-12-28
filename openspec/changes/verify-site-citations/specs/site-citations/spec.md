## Purpose

Trace each rendered citation to an unambiguous source on its own page and surface missing or misdirected references.

## ADDED Requirements

### Requirement: Page-local citation matching

The gate SHALL check rendered citations against their own page's reference blocks, distinguish author groups and reject missing or ambiguous targets.

#### Scenario: A rendered claim cites an author

- **WHEN** only another page or prose outside the bibliography contains the reference
- **THEN** validation fails with the page and citation

#### Scenario: A citation links a source

- **WHEN** a local reference marker points to an absent or mismatched ID
- **THEN** validation fails even when a different source on the page matches the text

#### Scenario: The build has no HTML

- **WHEN** the inventory is empty or consists solely of links
- **THEN** the command exits unsuccessfully
