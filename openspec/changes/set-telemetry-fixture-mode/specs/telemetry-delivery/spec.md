## ADDED Requirements

### Requirement: Reproducible fixture permissions

The delivery test SHALL establish its intended synthetic file mode independently of inherited process permissions.

#### Scenario: Private operator environment

- **WHEN** the test runs with umask 077
- **THEN** verify that the synthetic file has mode 0644 and that the client refuses to append to it
