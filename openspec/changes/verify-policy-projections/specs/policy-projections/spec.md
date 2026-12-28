## Purpose

Verify canonical policy and repository copies before repairing local instructions, preserving file permissions and unrelated content.

## ADDED Requirements

### Requirement: Canonical projection verification

The checker SHALL verify source metadata, target identity and delivery, and repository projections before allowing any home repair.

#### Scenario: Inconsistent mirror or source

- **WHEN** any configured digest, target role or repository block disagrees with the canonical policy
- **THEN** the checker exits with a configuration error and preserves installed instructions

#### Scenario: Local drift

- **WHEN** a present instruction file has one well-formed outdated block and repair is requested
- **THEN** replace only that block in an ordinary file and verify the result while preserving file permissions

#### Scenario: Incomplete installation

- **WHEN** strict mode encounters an absent home
- **THEN** report the missing file and fail without creating it
