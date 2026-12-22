## Purpose

Validate targets and confine reads to the selected roots. Compare exact bytes and restrict repair suggestions to managed policy blocks. Include the four repository and four installed instruction files.

## ADDED Requirements

### Requirement: Independent exact comparisons

The detector SHALL require distinct files for an exact comparison even when two different paths or roots select the same file.

#### Scenario: Aliased inputs

- **WHEN** the exact output and reference have the same device and inode
- **THEN** report drift without suggesting a repair

#### Scenario: Independent copy

- **WHEN** the output and reference are distinct regular files with identical bytes
- **THEN** report a passing exact comparison
