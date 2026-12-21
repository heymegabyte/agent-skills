## Purpose

Protect sensitive data and preserve trace context while distinguishing measurements, local records and collector acknowledgments. Identify estimates and unknown outcomes.

## ADDED Requirements

### Requirement: Local MCP telemetry receipts

MCP SHALL acknowledge a local write only after persistence and distinguish it from delivery.

#### Scenario: Storage unavailable

- **WHEN** the score destination cannot be written
- **THEN** the tool reports an execution error

#### Scenario: Legacy content

- **WHEN** a caller inspects trace storage
- **THEN** status includes bounded summaries without disclosing prompts or malformed lines
