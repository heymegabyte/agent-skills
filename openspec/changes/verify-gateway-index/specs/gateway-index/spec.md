## Purpose

Keep gateway discovery faithful to visible text and YAML metadata as files change, while preserving exact content for retrieval.

## ADDED Requirements

### Requirement: Source-accurate catalog metadata

The gateway SHALL derive compact metadata from top-level YAML fields and Markdown outside fenced examples.

#### Scenario: Rich header

- **WHEN** a document uses comments, escaped scalars or multiline sequences
- **THEN** search uses the decoded fields and retains the exact body for loading

#### Scenario: Fenced illustration

- **WHEN** the first paragraph follows an example inside a tilde or long backtick fence
- **THEN** only visible prose and headings contribute to discovery

### Requirement: Stable index publication

The gateway SHALL preserve canonical discovery after incremental changes and publish a complete cache snapshot.

#### Scenario: Redundant reference

- **WHEN** a watcher reports an edit beneath a shadowed package
- **THEN** the resulting entries and digest match a fresh build

#### Scenario: Cache publication fails

- **WHEN** a complete cache cannot be installed
- **THEN** the writer returns false and removes its own temporary output
