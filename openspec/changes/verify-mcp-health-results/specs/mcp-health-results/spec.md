## Purpose

Show transport readiness for every configured MCP server while avoiding local process launches and surfacing unknown results.

## ADDED Requirements

### Requirement: Report transport prerequisites

The health CLI SHALL report every configured server and SHALL return failure for an incomplete or unsuccessful report.

#### Scenario: Local launcher

- **WHEN** a configured executable exists
- **THEN** verify file and execute permissions without running the program or installing packages

#### Scenario: Mixed configuration

- **WHEN** one entry has a malformed URL or command
- **THEN** mark it unknown and preserve results for the remaining entries

#### Scenario: Unsuccessful report

- **WHEN** an entry is unknown or unreachable
- **THEN** finish the selected JSON or text output and exit with code 1
