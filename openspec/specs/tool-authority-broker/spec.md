# tool-authority-broker Specification

## Purpose

Centralizes external-action authority in an auditable broker that earns narrowly scoped autonomy from verified execution evidence.

## Requirements

### Requirement: External tools are brokered at call time

Every connected external action SHALL be evaluated against effective company, project, issue, routine, agent, gateway, tool, argument, risk, credential, trust-boundary, and time policy.

#### Scenario: No policy or scoped grant permits a call

- **WHEN** an agent requests an external action without matching authority
- **THEN** the broker denies the call and records a sanitized decision reason

### Requirement: New policy can be simulated without execution

The broker SHALL support side-effect-free evaluation of proposed policies and representative calls.

#### Scenario: A policy changes from deny to allow

- **WHEN** the candidate policy is replayed against historical envelopes
- **THEN** the system reports changed decisions and executes no external tool

### Requirement: Trust is promoted narrowly and revoked automatically

Repeated verified calls MAY earn expiring trust scoped to the exact tool identity, schema, argument envelope, actor, context, and risk class; drift or regression SHALL revoke it.

#### Scenario: Tool schema changes after promotion

- **WHEN** the discovered tool schema hash differs from the trusted version
- **THEN** the trust rule stops authorizing calls until re-evaluated

### Requirement: Secrets are run-bound and just in time

Agents SHALL receive only granted aliases until a live authorized run requests a specific value, and every successful read SHALL be audited.

#### Scenario: Low-trust or expired run requests a value

- **WHEN** the run lacks a live matching grant
- **THEN** the value is not returned and the denial is recorded without revealing the secret
