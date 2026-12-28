# Spec Delta

## Purpose

Give every operator a consistent way to identify the current Paperclip and Kasm service owners.

## ADDED Requirements

### Requirement: Current fleet ownership

The shared guides SHALL direct portfolio orchestration to Paperclip on Legion
and native Docker desktops to Omen while keeping both hosts eligible in Coolify.

#### Scenario: Choosing where to run a project

- **WHEN** an eligible Paperclip issue needs a worker
- **THEN** the guidance assesses Legion first, preserves holds, ranks qualified placements
  by expected time to verified integration, and prefers owned compute when estimates are comparable
- **AND** it requires confirmed capacity and funded reservations before any paid overflow
- **AND** Omen, the retired Ubuntu VM and GitHub runners provide no project capacity

#### Scenario: Choosing an interactive desktop

- **WHEN** a desktop needs GPU access
- **THEN** the guidance selects native Kasm Workspaces on Omen and verifies private ingress,
  container health, ZFS, graphics and session behavior separately

### Requirement: Recovery authority

The guidance SHALL distinguish historical inventory and saved client settings from current access.

#### Scenario: Reading an old VM or client reference

- **WHEN** a reference uses the former controller, an unsupported model route or a retired runner
- **THEN** the operator can identify the replacement and verify its service and identity
- **AND** a failed check preserves the hold without starting another controller or widening a grant
