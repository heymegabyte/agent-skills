## Purpose

Keep the private skills catalog in sync with reviewed changes on main while protecting publisher credentials and preserving the last verified version of each skill.

## ADDED Requirements

### Requirement: Validate committed skills before private publication

The release workflow SHALL build deterministic bundles from canonical skill directories at the reviewed main revision, exclude generated mirrors and scan the bundles before approval.

#### Scenario: A newer revision takes precedence

- **WHEN** main advances while the release workflow is validating a revision
- **THEN** the older run must withhold publication approval

### Requirement: Protect publisher credentials and existing skills

The private publisher SHALL verify workflow approval for the current main revision, keep its key outside the checkout, and confirm each replacement by readback before retiring a previous generated version.

#### Scenario: A replacement cannot be verified

- **WHEN** the publisher cannot confirm the replacement or the local source is missing
- **THEN** it must preserve the existing hosted skill
- **AND** it must report the incomplete publication
