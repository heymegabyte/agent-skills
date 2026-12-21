## Purpose

Advertise VoiceKit first and local Piper as a conditional fallback without initiating synthesis.

## ADDED Requirements

### Requirement: Advertise VoiceKit first and local Piper as a conditional fallback without initiating synthesis.

The implementation SHALL advertise VoiceKit first and local Piper as a conditional fallback without initiating synthesis.

#### Scenario: the planning plugin is loaded without user settings

- **WHEN** the planning plugin is loaded without user settings
- **THEN** expose the two supported planning defaults and register no provider calls.
