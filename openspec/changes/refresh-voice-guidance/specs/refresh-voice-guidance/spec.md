## Purpose

Preserve usable voice experiences when hosted speech is unavailable or unverified.

## ADDED Requirements

### Requirement: Route voice work through verified capabilities

The voice skill and website doctrine SHALL prefer VoiceKit and permit piper-local only for provisioned, licensed local speech synthesis.

#### Scenario: Missing local prerequisites

- **WHEN** hosted synthesis is unavailable and local provisioning or licensing is unverified
- **THEN** guidance retains text access, records the limitation and avoids an automatic vendor switch

#### Scenario: Preview receipt

- **WHEN** a preview reports configuration or an unverified grant
- **THEN** guidance withholds delivery and balance claims until independently confirmed

#### Scenario: Unsupported fallback operation

- **WHEN** the requested operation requires telephone handling, transcription or a hosted podcast workflow
- **THEN** local speech synthesis cannot stand in for that service
