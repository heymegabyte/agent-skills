## Purpose

Keep specialist skills available when Codex runs inside Orca and detect missing entries caused by metadata limits or incomplete plugin discovery.

## ADDED Requirements

### Requirement: Verify native skill discovery

The diagnostic SHALL compare the initial catalog of a completed native Orca chat with eligible Codex skills for the same project, including installed plugins. It SHALL retain distinct files sharing a name and show only aggregate results.

#### Scenario: Complete eligible inventory

- **WHEN** every eligible skill name and resolved file appears once in a completed chat without a budget warning
- **THEN** verification passes and reports explicit-only skills separately

#### Scenario: Incomplete evidence

- **WHEN** the catalog differs, the project or client does not match, a budget warning appears or the chat has yet to finish
- **THEN** verification returns a nonzero exit status without revealing the chat or account
