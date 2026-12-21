## Purpose

Preserve operator settings, plugin order and recovery backups across repeated host setup while configuring approved model routes for new profiles.

## ADDED Requirements

### Requirement: Preserve host state

Setup SHALL preserve owner guidance, credentials, configured provider options, plugin order and the first pre-fleet gateway backup across repeated runs.

#### Scenario: Existing host

- **WHEN** the same setup runs twice
- **THEN** unchanged configuration bytes and timestamps remain stable and managed sensitive files are private

#### Scenario: Invalid input

- **WHEN** managed JSON is malformed or its destination is a symlink
- **THEN** setup stops before modifying configuration or the linked destination

### Requirement: Use fleet routing

Fresh OpenCode profiles SHALL use approved LiteLLM models and separate environment references for direct and gateway credentials.

#### Scenario: Owner profile

- **WHEN** an operator already maintains OpenCode JSONC
- **THEN** setup preserves that file and does not create competing JSON defaults
