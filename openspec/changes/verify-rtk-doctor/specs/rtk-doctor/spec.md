## Purpose

Verify that the selected RTK integration is enabled and responds to the intended startup probe without exposing the prompt.

## ADDED Requirements

### Requirement: Check selected doctor evidence

The doctor SHALL classify malformed or disabled profile declarations and unrelated startup output as insufficient evidence.

#### Scenario: Profile selection

- **WHEN** a selected profile explicitly disables its hook or contains an invalid plugin declaration
- **THEN** required declaration checks fail while the report keeps unrelated results

#### Scenario: Prompt startup

- **WHEN** JSON contains the marker only in metadata or in a different prompt
- **THEN** startup remains unavailable and diagnostics omit the payload

#### Scenario: Empty selection

- **WHEN** the caller supplies an empty model identifier
- **THEN** argument parsing fails before any executable probe
