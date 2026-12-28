## Purpose

Preserve visual evidence requirements and provider permissions across selection, fallback and execution.

## ADDED Requirements

### Requirement: Reject visual profiles

The DeepSeek router SHALL refuse the visual QA profile before warming or invoking a provider, including aliases.

#### Scenario: Visual agent selected for a run

- **WHEN** the caller selects visual QA using a supported agent flag
- **THEN** the command exits with a configuration error without launching OpenCode

### Requirement: Honest coverage

The coverage report SHALL distinguish a required frontier profile from profiles eligible for Flash.

#### Scenario: Missing visual profile

- **WHEN** the required visual profile is absent
- **THEN** coverage reports drift in the frontier bucket
