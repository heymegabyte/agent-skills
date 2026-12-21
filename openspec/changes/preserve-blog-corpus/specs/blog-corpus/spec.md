## Purpose

Read and update literal TypeScript blog records without executing the module or losing metadata, legacy content or surrounding declarations.

## ADDED Requirements

### Requirement: Preserve literal post data

The editor SHALL read one exported literal blogPosts array without executing TypeScript and SHALL retain unrelated fields when changing posts.

#### Scenario: Imported and legacy data

- **WHEN** a corpus contains typed blocks or an older content array
- **THEN** the editor reads its data and preserves hero paths, levels, additional metadata and surrounding declarations

#### Scenario: Unusable corpus

- **WHEN** the module has no unambiguous literal export, includes executable values or contains duplicate slugs
- **THEN** parsing fails without producing a replacement

#### Scenario: Fresh import

- **WHEN** validated importer records are rendered
- **THEN** the TypeScript export can be parsed again without losing data
