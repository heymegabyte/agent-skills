## Purpose

Identify confirmed broken documentation links while bounding redirect destinations and making skipped checks visible.

## ADDED Requirements

### Requirement: Trustworthy link reports

The checker SHALL preserve meaningful URL components and distinguish failures from skips.

#### Scenario: Removed document

- **WHEN** the final response confirms 404 or 410
- **THEN** retain the source location and fail the report

#### Scenario: Incomplete scan

- **WHEN** no eligible link was checked
- **THEN** a live check cannot report success

### Requirement: Constrain network requests

Each hop SHALL use a validated public address under the original deadline.

#### Scenario: Internal redirect

- **WHEN** a redirect points to a restricted destination
- **THEN** stop before connecting and report the failed redirect
