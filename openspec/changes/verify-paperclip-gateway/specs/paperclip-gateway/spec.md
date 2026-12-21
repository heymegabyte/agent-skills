## Purpose

Let the standalone CLI follow paginated gateway results and correlate streamed replies without replaying failed calls.

## ADDED Requirements

### Requirement: Independent command dispatch

The CLI SHALL require the compiled skill catalog only for local catalog commands.

#### Scenario: Standalone package

- **WHEN** the package has no gateway build and a gateway command receives a valid reply
- **THEN** the CLI returns the matching result

#### Scenario: Invalid input

- **WHEN** a search limit is invalid or tool arguments are not an object
- **THEN** the CLI fails before performing the query

### Requirement: Observable tool completion

The CLI SHALL correlate JSON and streamed replies, follow pagination and avoid replaying failed calls.

#### Scenario: A call fails

- **WHEN** a transport failure occurs while invoking a namespaced tool
- **THEN** the command fails after one invocation

#### Scenario: Streamed reply

- **WHEN** a notification precedes a matching response
- **THEN** the command consumes the matching result and checks the tool error flag
