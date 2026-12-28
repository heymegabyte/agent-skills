## Purpose

Select relevant skills and their dependencies within budget using the request, project and session. Preserve permissions and evidence when handing off work.

## ADDED Requirements

### Requirement: Explicit operations routing

The router SHALL shortlist the corresponding operations skill on an explicit phrase without unconditionally selecting it for other projects.

#### Scenario: Named workflow

- **WHEN** a prompt requests an MCP portal, OpenClaw fleet diagnostics or a Paperclip stage verdict
- **THEN** the corresponding skill appears on the offline shortlist through its trigger

#### Scenario: Adjacent operations

- **WHEN** a request concerns generic tooling, unrelated product work or general issue tracking
- **THEN** these skills receive no phrase boost or path selection from those terms alone

### Requirement: Preserve protocol and review gates

The skills SHALL retain scoped authority and readback checks for the selected workflow.

#### Scenario: Version-specific readiness

- **WHEN** the client uses the MCP 2026-07-28 lifecycle
- **THEN** readiness checks use request metadata and discovery without requiring a legacy handshake

#### Scenario: Requested revisions

- **WHEN** the active participant requests changes on Paperclip 2026.1005.0
- **THEN** the workflow checks the persisted verdict and resulting assignment before claiming success
