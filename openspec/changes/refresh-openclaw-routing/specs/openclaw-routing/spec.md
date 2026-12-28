## Purpose

Guide OpenClaw operators through route selection and diagnostics without unintended dispatch or mutation.

## ADDED Requirements

### Requirement: Safe operator guidance

OpenClaw guidance SHALL preserve provider permissions and distinguish diagnostics from mutations.

#### Scenario: Operator chooses a provider

- **WHEN** the bundled routing guide is used
- **THEN** the provider checks match the portable guide and preserve approval controls

#### Scenario: Operator checks Cloudflare settings

- **WHEN** the operator only wants a preview
- **THEN** the guide specifies manifest-only mode and warns about the full write scope of an unqualified invocation
