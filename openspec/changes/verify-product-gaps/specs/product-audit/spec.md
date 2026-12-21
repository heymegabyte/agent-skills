## Purpose

Keep product discovery within the requested scope and require observed behavior and operational evidence before declaring readiness.

## ADDED Requirements

### Requirement: Bounded discovery

The hydrator SHALL keep product markers provisional, track unit and browser review separately, and avoid expanding focused tasks into unrelated product work.

#### Scenario: Existing files

- **WHEN** configuration files or directories exist for every surface
- **THEN** the brief preserves verification work for each and never infers a completed implementation from presence alone

#### Scenario: Focused task

- **WHEN** a material change is scoped to one concern
- **THEN** the discovery pass omits unrelated product features

### Requirement: Explicit Cloudflare work

The readiness gate SHALL require Cloudflare operations evidence for explicit material Cloudflare changes with or without a local configuration file.

#### Scenario: Empty repository

- **WHEN** the request asks to deploy a Cloudflare Worker and no Wrangler file exists
- **THEN** operations review remains pending and configuration remains unverified
