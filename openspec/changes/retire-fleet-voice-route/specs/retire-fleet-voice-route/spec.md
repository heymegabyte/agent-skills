## Purpose

Keep generated fleet voice settings and reported provider order consistent with supported speech routes.

## ADDED Requirements

### Requirement: Supported speech routes

Fleet generators and telemetry SHALL list VoiceKit first and local Piper second. Generated guidance SHALL require local verification before relying on Piper.

#### Scenario: New repository

- **WHEN** a repository receives generated voice configuration and guidance
- **THEN** the manifest and adapter contain only the two supported choices and documentation describes local verification

### Requirement: Preserve operator configuration

Fleet synchronization SHALL update the exact former generated chain without overwriting custom provider order, disabled plugin settings or unrelated configuration.

#### Scenario: Existing disabled plugin

- **WHEN** a disabled plugin contains the historical default fallback list
- **THEN** the list is migrated and the plugin remains disabled
