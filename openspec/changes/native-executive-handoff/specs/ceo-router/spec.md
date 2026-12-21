## Purpose

Classify executive requests for the native host while preserving issue context. Leave dispatch, replies and completion decisions to the host.

## ADDED Requirements

### Requirement: Native executive dispatch

The classifier SHALL return an unhandled receipt without performing work or fabricating responses.

#### Scenario: A request arrives through a supported surface

- **WHEN** an executive request matches any supported prompt class
- **THEN** preserve its issue and surface, return ok false and leave both reply channels empty
- **AND** do not read private control-plane data, execute scripts or persist prompt text
