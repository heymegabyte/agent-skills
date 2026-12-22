## Purpose

Preserve sessions and backups containing shared files.

## ADDED Requirements

### Requirement: Protect shared snapshots

Cleanup SHALL skip any session or backup containing a regular file with multiple hard links and report the skipped entry in preview and apply modes.

#### Scenario: Two names share snapshot contents

- **WHEN** an expired session contains two links to one file and a separate expired session is eligible
- **THEN** preserve every entry in the shared session and remove only the eligible session on apply
