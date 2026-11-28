## ADDED Requirements

### Requirement: Installed policy checks verify exact content

The global-homes gate SHALL compare a present instruction file's single managed policy block to the canonical block and report drift for a missing, malformed, duplicate, or changed block.

#### Scenario: The installed policy body changes

- **WHEN** an installed instruction file changes the managed body while retaining the digest marker
- **THEN** the gate reports drift and a requested repair replaces only the managed block
