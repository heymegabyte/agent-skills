## Purpose

Keep cost forecasting useful without authorizing transactions through advisory roles.

## ADDED Requirements

### Requirement: Separate financial recommendations from execution

The coordinator and cost profiles SHALL limit grants to their declared responsibilities and avoid implying permission to spend, cancel or reconfigure services.

#### Scenario: Coordinator reviews a budget

- **WHEN** a coordinator receives a cost estimate
- **THEN** it may plan or delegate verification without receiving a general shell or wildcard server grant

#### Scenario: Estimate lacks a current rate

- **WHEN** an analyst lacks a verified account plan or applicable unit price
- **THEN** the report identifies the missing evidence and separates provisional projections from measured spend

#### Scenario: Generated profile discovery

- **WHEN** the catalog changes
- **THEN** the architecture map reflects the current profile descriptions and aliases
