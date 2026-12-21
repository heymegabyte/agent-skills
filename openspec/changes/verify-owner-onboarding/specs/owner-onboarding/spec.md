## Purpose

Protect private owner drafts from stale approvals and confirm the exact approved revision in production before reporting success.

## ADDED Requirements

### Requirement: Confirm owner edits

The onboarding guide SHALL keep edits private until an authorized owner approves the current draft and report success only for the verified release.

#### Scenario: A stale email request arrives

- **WHEN** the owner has already replaced a draft
- **THEN** approval of the older revision leaves the current draft unchanged

#### Scenario: Release verification is missing

- **WHEN** an approved revision has no matching production readback
- **THEN** the previous verified release remains the last reported success
