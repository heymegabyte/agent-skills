## Purpose

Add lint tools to existing projects without losing custom settings, and expose any installation or hook failure.

## ADDED Requirements

### Requirement: Repeatable project setup

The installer SHALL resolve its own assets independently of the target, preserve existing choices by default, back up changed originals and surface installation failures.

#### Scenario: Existing project

- **WHEN** a target has custom scripts and configuration
- **THEN** the default install adds missing pieces while preserving user choices and a repeated configuration pass produces no changes

#### Scenario: Inconsistent input

- **WHEN** a project has ambiguous managers, invalid metadata or a redirected output
- **THEN** setup stops before updating project files

#### Scenario: Tool failure

- **WHEN** the selected package manager or required hook installation fails
- **THEN** the process exits unsuccessfully without claiming completion
