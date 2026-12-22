## Purpose

Keep checkpoint graph transport predictable across caller disconnects and preserve the existing OpenCode evidence boundary.

## ADDED Requirements

### Requirement: Close failed graph streams

The bridge SHALL report a single generic failure on broken local streams and preserve successful response bytes.

#### Scenario: Caller disconnect

- **WHEN** the output stream closes before a service reply
- **THEN** the bridge closes the socket and exits unsuccessfully without an uncaught stack

#### Scenario: Delayed response

- **WHEN** the service sends a reply after normal input EOF
- **THEN** the bridge forwards the complete reply and exits successfully

### Requirement: Filter OpenCode evidence tools

The adapter SHALL expose only the five approved evidence tools and preserve Bash output ownership.

#### Scenario: Configured module

- **WHEN** a named or default-object server hook supplies evidence and execution tools
- **THEN** the adapter keeps the evidence tools and skips its after hook for Bash
