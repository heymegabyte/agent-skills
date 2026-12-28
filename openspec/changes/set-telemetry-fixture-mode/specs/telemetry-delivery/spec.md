## Purpose

Make telemetry permission tests reliably detect unsafe log files even when the operator uses a restrictive file creation mask.

## ADDED Requirements

### Requirement: Reproducible fixture permissions

The delivery test SHALL establish its intended synthetic file mode independently of inherited process permissions.

#### Scenario: Private operator environment

- **WHEN** the test runs with umask 077
- **THEN** verify that the synthetic file has mode 0644 and that the client refuses to append to it
