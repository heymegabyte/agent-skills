## Purpose

Verify the two RTK declarations before treating upstream metadata as consistent with the installer.

## ADDED Requirements

### Requirement: Declared RTK release identity

The report SHALL verify both declared Git tag targets and require complete archive metadata even when a newer release exists.

#### Scenario: Moved tag

- **WHEN** an archive digest matches but the reference resolves to another commit
- **THEN** the review fails for that declaration

#### Scenario: Incomplete upload

- **WHEN** an archive has a matching name and digest but no completed upload or positive integer size
- **THEN** the review fails without installing or activating a release
