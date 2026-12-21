# Specification: Triad Convergence, Frontier OpenSpec & Langfuse Fail-Open

## Purpose

Connect iterative verification with accountable design decisions and reusable improvements across repositories while keeping tracing outages from blocking work.

## ADDED Requirements

### Requirement: Extracted Micro-Task Convergence Loops

Every UI widget, sub-feature, business rule, performance path, and security boundary SHALL execute the `CREATE → RENDER/EXECUTE → EXPERIENCE → CRITIQUE → MODIFY → COMPARE` micro-loop across all 16 visual states and 10 critique lenses.

#### Scenario: Interaction review

- **WHEN** a widget supports loading, error and success states
- **THEN** record the observed behavior and verify corrections in each applicable state

### Requirement: Parallel End-of-Turn Triad Sync

At the end of every prompt pass, the agent SHALL infer and apply reusable updates in parallel across `heymegabyte/agent-skills`, `heymegabyte/install.doctor`, and `heymegabyte/theme.tools` (`ui.theme.tools`), saving in-flight or future work via OpenSpec and linking each OpenSpec change to a Paperclip issue.

#### Scenario: Ownership boundary

- **WHEN** a reusable improvement falls outside the active repository or authority
- **THEN** record it for the owning repository and leave implementation pending authorization

### Requirement: Frontier Architect Authorship for OpenSpec

OpenSpec `proposal.md`, `design.md`, `tasks.md`, and `specs/` SHALL be authored exclusively by a Frontier Architect (`claude` with full hydrated context, `codex`, or `antigravity`) and SHALL NOT be authored by `opencode`.

#### Scenario: Implementation handoff

- **WHEN** an implementation worker identifies a change to the approved design
- **THEN** route the proposed change to the assigned frontier architect before modifying the specification

### Requirement: Langfuse Always-On with Graceful Timeout Fallback

All LLM/agent/Worker surfaces SHALL trace to Langfuse with a bounded timeout of at most `2500ms` (also the default) and fail open gracefully when Langfuse is unreachable.

#### Scenario: Telemetry outage

- **WHEN** the configured tracing deadline expires
- **THEN** continue the primary task and preserve the bounded failure signal
