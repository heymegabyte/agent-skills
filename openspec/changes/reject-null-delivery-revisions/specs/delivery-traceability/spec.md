## ADDED Requirements

### Requirement: Delivery revisions exclude the null Git object ID

Delivery traces SHALL reject forty zeroes as a source, integrated, tested, remote or consumer revision.

#### Scenario: Matching null revisions cannot close a task

- **WHEN** the integrated, tested and observed remote revisions are all forty zeroes
- **THEN** reconciliation reports invalid and incomplete evidence and preserves the previous ledger

#### Scenario: A nonzero revision has leading zeroes

- **WHEN** valid matching observations use a forty-character hexadecimal revision with a nonzero final digit
- **THEN** the leading zeroes do not prevent reconciliation
