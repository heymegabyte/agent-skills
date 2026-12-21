## Purpose

Keep Paperclip speech recommendations usable after hosted model retirement without implying that a local voice is installed.

## ADDED Requirements

### Requirement: Expose only the approved voice route

Both built-in adapters SHALL keep VoiceKit primary and advertise only Piper as a conditional local fallback.

#### Scenario: Credit planning

- **WHEN** a caller requests grant status or a usage estimate
- **THEN** the plan lists VoiceKit followed by Piper, requires local verification and leaves the balance unverified

#### Scenario: Synthesis planning

- **WHEN** a caller requests either synthesis preview
- **THEN** the preview reports no delivery and identifies the same unverified local fallback
