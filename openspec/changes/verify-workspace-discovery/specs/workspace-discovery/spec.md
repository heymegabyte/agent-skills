## Purpose

Help contributors find the applicable workspace rules and verify changes independently before release or modification of shared systems.

## ADDED Requirements

### Requirement: Discoverable workspace checks

The four workspace rules SHALL state when they apply and preserve independent validation before shipping or modifying a shared system.

#### Scenario: Redirect after a successful image build

- **WHEN** the documented smoke check receives only HTTP redirects
- **THEN** it fails the run and cleans up its own container

#### Scenario: Routine revision

- **WHEN** a revision needs routine verification
- **THEN** the manual-only rule directs the operator to an independent runner and preserves release gates
