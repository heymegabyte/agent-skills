## Purpose

Keep protected conference decisions attributable to the requested action and independent reviewer families.

## ADDED Requirements

### Requirement: Recognize destructive push arguments

The conference SHALL apply destructive-operation review to literal forced refspecs, force options, deletion arguments, mirror pushes and pruning.

#### Scenario: Scoped repository

- **WHEN** Git receives a repository directory before a push with a forced refspec
- **THEN** the conference requires two eligible architects and scoped authority

#### Scenario: Remove a remote branch

- **WHEN** a push supplies a named destination with an empty source
- **THEN** missing destructive-operation authority blocks review

#### Scenario: Ordinary push

- **WHEN** a push uses the bare matching refspec and a separate command uses a force flag
- **THEN** the push alone does not trigger destructive-operation review
