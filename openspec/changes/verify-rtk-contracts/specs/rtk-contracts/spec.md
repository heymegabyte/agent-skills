## Purpose

Qualify RTK against isolated repositories and reject inconsistent command evidence before reporting a result.

## ADDED Requirements

### Requirement: Reliable qualification evidence

The qualification runner SHALL isolate repository fixtures and reject missing or ambiguous evidence.

#### Scenario: Invocation from a Git hook

- **WHEN** the caller has selected its own working tree or index
- **THEN** the conflict and status probes use only their fixture repositories

#### Scenario: Ambiguous JSON or invalid counts

- **WHEN** a reporter repeats fields, supplies malformed output or substitutes booleans for counters
- **THEN** the corresponding check fails

#### Scenario: Explicit empty command

- **WHEN** an optional executable is requested with a blank value
- **THEN** argument parsing rejects the request before running probes
