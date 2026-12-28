## Purpose

Reconcile model routes and portal identities against complete inventories, preserving matching configurations and exposing unconfirmed changes.

## ADDED Requirements

### Requirement: Truthful reconciliation outcomes

The reconciler SHALL plan against complete inventories, preserve matching routes and report success only for confirmed operations with no outstanding required inputs.

#### Scenario: Matching deployed graph

- **WHEN** the active version already contains the desired model graph
- **THEN** record an unchanged route without creating or deploying another version

#### Scenario: Missing configured model

- **WHEN** the declared fallback lacks a provider or model
- **THEN** report the incomplete route and leave its deployed graph untouched

#### Scenario: Conflicting identity

- **WHEN** a portal shares only one of its requested ID and hostname
- **THEN** end reconciliation unsuccessfully before applying planned changes

#### Scenario: Incomplete response

- **WHEN** a provider response cannot confirm the requested resource
- **THEN** signal failure without reporting the operation as successful
