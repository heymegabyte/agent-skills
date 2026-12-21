## Purpose

Preserve driver failures, flag observations and trace identities while distinguishing consent-aware telemetry previews from actual delivery.

## ADDED Requirements

### Requirement: Preserve actual results

The runner SHALL report driver failure, preserve observed flag values, correlate recorded traces and distinguish previews from dispatched telemetry.

#### Scenario: Driver termination

- **WHEN** the child exits abnormally
- **THEN** the wrapper returns failure and preserves completed output

#### Scenario: Missing flag observation

- **WHEN** the caller supplies no evaluation result
- **THEN** no preview reports a positive observation

#### Scenario: Local trace replay

- **WHEN** RTK counters are stored locally
- **THEN** the status summary includes the trace ID returned to the caller

#### Scenario: Advertising consent

- **WHEN** the GA4 event and purchase builders or preview construct a payload
- **THEN** the consent object denies ad personalization
