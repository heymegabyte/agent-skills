## Purpose

Measure the first successful workspace outcome independently of guide dismissal and count only members whose observation window has closed.

## ADDED Requirements

### Requirement: Count a verified first outcome

The first-run guide SHALL persist the first successful outcome once per workspace membership, permit independent dismissal and exclude immature observations from the activation rate.

#### Scenario: Solo member resumes a setup

- **WHEN** a member dismisses the guide and later saves a first draft twice
- **THEN** the first success survives the retry without requiring an invitation

#### Scenario: Observation window has not closed

- **WHEN** a member has less than one day of follow-up
- **THEN** that member contributes to neither count for the 24-hour rate
