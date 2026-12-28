## Purpose

Let a worker install the shared instructions offline while keeping the Paperclip controller and optional SDKs under host operator control.

## ADDED Requirements

### Requirement: Keep tooling on the host

The instructions package SHALL declare the controller and its adapters without requiring network downloads for a standalone offline skill installation.

#### Scenario: Consumer has no Paperclip installation

- **WHEN** the released archive is installed into an empty home without network access
- **THEN** all required bundled helpers and the portable instructions remain available
- **AND** no controller or adapter installation starts

#### Scenario: Controller dependencies are declared

- **WHEN** a Paperclip host consumes the instructions
- **THEN** the manifest and lock declare the same optional peer versions for the CLI and both SDKs
