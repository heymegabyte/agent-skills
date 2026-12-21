## Purpose

Keep VoiceKit discovery consistent with the capabilities available to the host.

## ADDED Requirements

### Requirement: Accurate VoiceKit configuration

The plugin SHALL preserve the fleet configuration keys and expose only capabilities implemented by its entry point.

#### Scenario: Plugin discovery

- **WHEN** the host reads the manifest and loads the entry point
- **THEN** both expose the same strict schema and neither claims a native provider

#### Scenario: Offline registration

- **WHEN** the host calls registration without credentials
- **THEN** the plugin loads as configuration only without accessing provider methods or opening a session
