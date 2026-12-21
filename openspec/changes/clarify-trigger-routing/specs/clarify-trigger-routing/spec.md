## Purpose

Distinguish general workflows from specialist checks in the portable skill router.

## ADDED Requirements

### Requirement: Qualify specialist triggers

The router SHALL preserve direct general workflow matches on the audited phrases and directly match specialist requests with explicit task context.

#### Scenario: Generic and specific prompts

- **WHEN** a user asks for a test without specifying performance
- **THEN** the verification workflow matches directly and performance has no direct trigger.

#### Scenario: Targeted review

- **WHEN** the user requests a performance test
- **THEN** the quality and performance skill matches directly.
