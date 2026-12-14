## ADDED Requirements

### Requirement: Verify the required journeys

The reporter SHALL reject missing, skipped, duplicated, flaky and expected-failure cases across required projects.

#### Scenario: A test passes on retry

- **WHEN** a required test has more than one attempt
- **THEN** release evidence is rejected
