## Purpose

Serve public pages only when the requested type and slug identify an approved, currently published record.

## ADDED Requirements

### Requirement: Match publication state to each page

Use approved evidence for six page families. A public lookup SHALL require the active flag, requested type and slug, and a currently published row.

#### Scenario: Reject incorrect evidence

- **WHEN** two types share a slug and one is withdrawn
- **THEN** the other type cannot satisfy the withdrawn request.
