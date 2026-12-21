## Purpose

Preserve harness authorization and exact shell output when considering RTK interception, including when filtering is disabled or permissions are unclear.

## ADDED Requirements

### Requirement: Preserve shell output and permission contracts

The agent shell integration SHALL preserve exact-output exceptions and the applicable harness authorization decision when considering a rewrite.

#### Scenario: Git produces NUL-delimited porcelain

- **WHEN** an agent issues `git status --porcelain=v1 -z`
- **THEN** the command SHALL run through the normal harness authorization path with raw output

#### Scenario: OpenCode permissions cannot be resolved

- **WHEN** the integration is unable to resolve the effective permission rules for the original invocation
- **THEN** it SHALL pass the original command through normal harness authorization

#### Scenario: RTK is disabled

- **WHEN** the agent service is launched with `RTK_DISABLED=1`
- **THEN** eligible invocations SHALL use the original harness command path
