## Purpose

Verify that a consumer can install and use the exact release archive in a controlled environment.

## ADDED Requirements

### Requirement: Verify installed consumer behavior

The controlled release verifier SHALL require consistent metadata, an observed archive with the pinned digest and a consumer that imports and exercises the installed package.

#### Scenario: metadata alone

- **WHEN** valid metadata is served without the expected archive
- **THEN** the result is blocked and no adoption is claimed.

#### Scenario: valid fixture

- **WHEN** the original fixture archive is served and matches the install and consumer checks
- **THEN** the receipt identifies controlled local evidence and includes observed behavior.
