## Purpose

Keep identity, permission, browser trust and release guidance consistent with verified operator scope and provider behavior.

## ADDED Requirements

### Requirement: Scoped identity and release evidence

Shared guidance SHALL separate user identity, machine permissions, billing eligibility and demonstrated outcomes.

#### Scenario: Identity integration

- **WHEN** an operator configures sign-in or service access
- **THEN** verify the intended audience, tenant and authorization independently of credential availability

#### Scenario: Browser rendering

- **WHEN** a trusted template renders a page with user content
- **THEN** only reviewed scripts receive a fresh response nonce and untrusted markup cannot acquire a policy grant

#### Scenario: Release review

- **WHEN** a project adopts a dependency or changes tracking
- **THEN** verify provenance, actual data flows, user choices and applicable policy before reporting success
