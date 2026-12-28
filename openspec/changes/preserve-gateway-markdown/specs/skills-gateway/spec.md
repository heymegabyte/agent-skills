## Purpose

Let clients find and retrieve skills, references and sections without losing Markdown content or mixing revisions across pages.

## ADDED Requirements

### Requirement: Markdown body fidelity

The gateway SHALL separate mapping frontmatter once and preserve the remaining body in full loads.

#### Scenario: Thematic breaks

- **WHEN** a Markdown document starts with a horizontal rule followed by prose
- **THEN** the load includes the prose and rule

#### Scenario: Windows Markdown

- **WHEN** a document uses CRLF and valid metadata
- **THEN** the index and section lookup recognize the same headings and full loads preserve body line endings

### Requirement: Discoverable descriptions and repeated headings

The gateway SHALL index multiline description text and retrieve all matching sections in order.

#### Scenario: Repeated headings

- **WHEN** a heading title appears in multiple branches
- **THEN** each matching branch is included once and unrelated branches are omitted

#### Scenario: Fenced site template

- **WHEN** the site template contains embedded code
- **THEN** real headings following the template remain addressable
