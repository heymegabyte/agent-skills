## Purpose

Keep adapter tests independent of developer credentials and configuration and enforce deadlines before launching providers.

## ADDED Requirements

### Requirement: Keep fixture launches local

The integration suite SHALL isolate provider lookup and Git operations from developer configuration and bound fixture subprocesses.

#### Scenario: Developer tools appear on the calling path

- **WHEN** the calling path contains extra directories
- **THEN** adapter children use the temporary fixture directory and standard operating system tools
- **AND** Git commands use the temporary home and ignore system configuration

#### Scenario: Deadline expires before either adapter starts

- **WHEN** a Python or JavaScript run has an expired deadline
- **THEN** the adapter exits with status 124 without recording a provider attempt or returning a reply
