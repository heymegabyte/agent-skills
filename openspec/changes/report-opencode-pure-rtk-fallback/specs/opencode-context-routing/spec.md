## Purpose

Preserve the caller’s graph and evidence settings when shell output filtering is unavailable. Report which presentation mode actually ran.

## ADDED Requirements

### Requirement: Pure-mode shell presentation fallback

The managed DeepSeek launcher SHALL report raw shell presentation when RTK interception is requested and OpenCode is in pure mode.

#### Scenario: Pure mode with RTK requested

- **WHEN** invocation options select pure mode and managed RTK is enabled
- **THEN** the launcher retains the caller's options and separately provided graph configuration
- **AND** it reports the fallback without staging the external RTK plugin or a recovery store
