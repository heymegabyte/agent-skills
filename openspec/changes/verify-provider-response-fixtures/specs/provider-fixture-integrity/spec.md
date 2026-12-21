## Purpose

Make local provider fixtures reject inconsistent responses even when the mock and handler agree.

## ADDED Requirements

### Requirement: Independent response expectations

The provider evaluation SHALL validate selected fields, nested array positions and lengths, operation-specific identifiers and supported schema constraints independently of the mock response.

#### Scenario: A plausible result belongs to another request

- **WHEN** a customer, service or email lookup returns a different identifier
- **THEN** the fixture fails even if the handler echoed the mock exactly

#### Scenario: A shape expectation is unsupported

- **WHEN** a fixture contains an unsupported validation keyword
- **THEN** the scorer fails instead of silently ignoring it

#### Scenario: Private provider detail appears in public output

- **WHEN** an error result repeats the upstream diagnostic
- **THEN** evaluation fails even if the result is flagged as an error
