## Purpose

Warn when a Bash fallback hides a failed package check while ignoring similar text in comments and quoted arguments.

## ADDED Requirements

### Requirement: Direct shell fallback

The rule SHALL associate success fallbacks with the package command they follow.

#### Scenario: Continued command

- **WHEN** a supported check has a direct success fallback on a continued line
- **THEN** the advisory reports the check

#### Scenario: Unrelated text

- **WHEN** a comment or separate command contains the fallback
- **THEN** the advisory does not attach it to the preceding check
