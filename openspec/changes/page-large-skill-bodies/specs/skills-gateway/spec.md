## Purpose

Let clients find and retrieve skills, references and sections without losing Markdown content or mixing revisions across pages.

## ADDED Requirements

### Requirement: Lossless bounded retrieval

The gateway SHALL support lossless retrieval of long skills through bounded load_skill results.

#### Scenario: Continue a long document

- **WHEN** a selected body exceeds the reply limit
- **THEN** the client can follow cursors to reconstruct every character in order

#### Scenario: Avoid stale continuations

- **WHEN** the rendered document changes before a continuation
- **THEN** the server rejects the old cursor and instructs the client to restart
