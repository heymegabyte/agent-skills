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

### Requirement: Locate a recent chat without a private path

The optional latest-chat diagnostic SHALL use a scoped, read-only index query for the active account and current project. It SHALL examine at most one native Orca rollout and SHALL preserve the existing explicit path mode.

#### Scenario: A fresh Mac chat is available

- **WHEN** the newest matching single-turn Orca chat is less than a day old and uniquely identified
- **THEN** verify the local session against the same stable plugin inventory and report aggregate results

#### Scenario: Evidence cannot be trusted

- **WHEN** the latest matching result is tied, stale, incomplete, outside the session tree, linked or inconsistent with the index
- **THEN** return unavailable evidence without exposing paths or conversations and without substituting an older success

### Requirement: Distinguish a recorded budget warning from a changed plugin inventory

The diagnostic SHALL report missing and unexpected name and file pairs, including the number of missing pairs from the plugin cache. It SHALL count duplicate instances separately, avoid printing identities and fail any mismatch regardless of its suspected cause.

#### Scenario: A plugin refresh changes the first list

- **WHEN** a previously seen plugin is now installed under a different path and another plugin is newly available
- **THEN** the check reports two missing plugin pairs and one unexpected pair without inventing a budget warning or skipping the mismatch
