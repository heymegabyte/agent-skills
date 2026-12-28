## Purpose

Keep operational examples usable without local account or machine details.

## ADDED Requirements

### Requirement: Portable operating examples

The guides SHALL separate missing evidence from successful outcomes and describe the provider and persistence contracts that each example assumes.

#### Scenario: Missing route measurements

- **WHEN** an observation window has no eligible events
- **THEN** the calculation returns an explicit unknown result

#### Scenario: Repeated requests

- **WHEN** attempts exceed the limit for one identity
- **THEN** the stored counter denies excess attempts until the window expires

#### Scenario: Provider receipt

- **WHEN** the transactional mail service accepts a request
- **THEN** the example records acceptance separately from downstream delivery
