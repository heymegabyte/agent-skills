## ADDED Requirements

### Requirement: Git-backed package checks enforce source membership

The npm archive verifier SHALL reject project files without a regular stage-zero source entry.
It SHALL exclude intent-to-add paths from eligible source files and keep local filenames private.

#### Scenario: Local file matches archive bytes

- **WHEN** npm packs a local-only file that also exists under the source directory
- **THEN** the check fails even when its bytes match and a required list names it

#### Scenario: An intended project file is staged

- **WHEN** the author stages the regular file and its extracted bytes match
- **THEN** it passes membership checks and bundled dependencies remain subject to lock verification
