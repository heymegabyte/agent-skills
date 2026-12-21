## Purpose

Preserve the caller’s graph and evidence settings when shell output filtering is unavailable. Report which presentation mode actually ran.

## ADDED Requirements

### Requirement: Independent Context Mode configuration

The DeepSeek wrapper SHALL retain explicitly requested Context Mode evidence tools when RTK presentation is disabled or unavailable and the invocation permits plugin loading.

#### Scenario: Independent fallback

- **WHEN** the caller provides the Context Mode plugin path and RTK presentation cannot be used
- **THEN** Context Mode and separately supplied graph configuration remain available
- **AND** the wrapper preserves explicitly supplied inline configuration and pure-mode behavior
