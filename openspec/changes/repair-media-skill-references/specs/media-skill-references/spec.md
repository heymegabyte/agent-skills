## Purpose

Help media agents locate the correct bundled or revision-specific resources and distinguish sampled frame checks from complete render reviews.

## ADDED Requirements

### Requirement: Resolve external media resources

Each portable media entry point SHALL identify the source revision, provide working links and distinguish upstream files from local project assets.

#### Scenario: Standalone agent

- **WHEN** the provider has only the entry point
- **THEN** it can follow immutable links and determine how to prepare and verify a checkout before execution
- **AND** missing resources are reported if no checkout or network is available

#### Scenario: Existing plugin

- **WHEN** a provider loads the official plugin
- **THEN** the installed launcher and matching bundled references take precedence

#### Scenario: Translation comparison

- **WHEN** a Remotion translation needs validation
- **THEN** the guide resolves its linter and distinguishes sampled checks from scoring every rendered frame
