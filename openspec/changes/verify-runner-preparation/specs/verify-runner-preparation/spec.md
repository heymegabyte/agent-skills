## Purpose

Ensure preparation verifies the actual worker release while keeping registration an explicit operation.

## ADDED Requirements

### Requirement: Verify prepared workers

Preparation SHALL verify release metadata, archive content, executable version and worker contents before reporting success.

#### Scenario: Existing contents differ

- **WHEN** an existing worker differs from a clean release extraction
- **THEN** preparation preserves it without executing its files and withholds success

#### Scenario: Registration follows preparation

- **WHEN** explicit registration finds an unregistered worker matching the current verified archive
- **THEN** it accepts that worker after independent comparison and applies the normal access checks
