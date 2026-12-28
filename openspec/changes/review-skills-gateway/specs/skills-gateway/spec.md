## Purpose

Let clients find and retrieve skills, references and sections without losing Markdown content or mixing revisions across pages.

## ADDED Requirements

### Requirement: Consistent skill discovery

The gateway SHALL expose canonical numbered, named root and packaged skills with their nested references once, and resolve exact indexed paths.

#### Scenario: A client searches a named package

- **WHEN** search returns a skill with a name shared by a rule or reference
- **THEN** the indicated load handle resolves that skill and preserves Markdown and fenced code

#### Scenario: The watcher refreshes the catalog

- **WHEN** an indexed path moves or its metadata changes
- **THEN** incremental discovery agrees with a fresh build
