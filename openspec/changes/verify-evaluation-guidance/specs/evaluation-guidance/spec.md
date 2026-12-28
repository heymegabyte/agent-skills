## Purpose

Make evaluation scores reproducible by checking sample identity, deterministic outcomes and completeness of each required rating.

## ADDED Requirements

### Requirement: Recorded output evaluation

The sample grader SHALL validate case and sample identities, apply deterministic checks before scoring and compute the arithmetic mean of all required dimensions locally.

#### Scenario: Incomplete grader output

- **WHEN** a review omits a dimension or supplies a composite instead
- **THEN** the grader rejects the review

#### Scenario: Unacceptable output

- **WHEN** an output fails a deterministic check
- **THEN** the result fails without a numeric composite or mandatory judge response

#### Scenario: Empty suite

- **WHEN** no cases are selected
- **THEN** evaluation cannot pass
