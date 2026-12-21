## Purpose

Catch prompt leaks with portable tests and independently exercise the governed handoff through the real Bun wrapper.

## ADDED Requirements

### Requirement: Exercise prompt regression suites

The catalog command SHALL execute the portable prompt suites and propagate test failures without requiring Bun.

#### Scenario: A native prompt regression

- **WHEN** an offline fixture detects a leaked prompt
- **THEN** the catalog run fails before reporting success

#### Scenario: Trusted host integration

- **WHEN** a maintainer runs the governed handoff tests
- **THEN** a real Bun subprocess must receive matching input through the wrapper
