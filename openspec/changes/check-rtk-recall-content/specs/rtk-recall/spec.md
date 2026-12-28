## Purpose

Require meaningful native recovery evidence in CLI qualification.

## ADDED Requirements

### Requirement: Complete search replay

The ripgrep contract SHALL reject missing, unrelated or reordered recall output even on successful process exit.

#### Scenario: Successful but empty replay

- WHEN native recall exits zero with no bytes after a successful fixture search
- THEN the ripgrep contract fails

#### Scenario: Known presentation difference

- WHEN all fixture rows match a documented native rendering
- THEN the report records that rendering as accepted and reports raw byte equality independently
