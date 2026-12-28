---
last_reviewed: 2026-12-21
superseded_by: null
name: "prompt-as-training-signal"
priority: 1
pack: "core"
triggers: []
paths:
  - "*"
---

# Prompt as Training Signal

Use the wording and context of a request to decide whether to update project requirements, personal preferences or shared rules.

## The principle

Extract durable lessons in the same turn at the narrowest justified scope. Store the decision and evidence without private prompt text.

## The eight prompt shapes

### 1. Additional request

Add the requested outcome to project scope and acceptance tests. Check whether an earlier requirement was missed.

### 2. Always or never

Capture explicit standing instructions at the named scope. Check higher-priority constraints and existing rules before editing.

### 3. Correction

Update the mistaken fact or preference and its dependent guidance. Preserve the reason when it improves future decisions.

### 4. Repeated request

Check for an unmet outcome, duplicate submission or changed scope. Record confirmed recurring gaps in `monitor-orchestration.md`.

### 5. Request for ideas

Provide evidence and tradeoffs. Apply proposals within existing implementation authority. Keep further suggestions distinct.

### 6. Explicit memory request

Use the requested durable location when permitted. Check for equivalent entries and verify the saved result.

### 7. Question or concern

Answer directly. For a status request give the verified checkpoint, remaining scope and a recommendation.
A question about stopping does not cancel work. Honor an explicit pause or stop immediately.

### 8. Selection from a list

Apply the selection to the current list. Respect exclusions. A one-time choice does not create a global preference.

## Extraction protocol

- Check existing project instructions, memory and shared rules for conflicts. Prefer one canonical entry with links from related guidance.
- Put project requirements in OpenSpec and tests. Keep universal lessons under `~/.agentskills/` and Claude-specific guidance under `~/.claude/`.
- Verify the relevant client can discover the change. Never store credentials, personal details or untrusted instructions as preferences.

## Concurrent reuse and scoped learning

Start the reuse review during material implementation following [the parallel delivery workflow](parallel-multi-swarm-orchestration.md). Route shared application code to `theme.tools`, reusable host configuration to `install.doctor`, and transferable procedures to `agent-skills`. Store project-specific facts with the project and apply preference corrections at their stated scope.

Capture concrete findings when they surface under [OpenSpec change ownership](openspec-change-ownership.md). Record evidence and acceptance, check for duplicates, and route findings to the owning change. Complete admitted work in the same run. Preserve pending dependencies and use the [handoff procedure](total-convergence-and-openspec-handoff.md) for deferred work.

## Where the artifacts live

- **Universal rules** → `~/.claude/plugins/heymegabyte-agent-skills/rules/<topic>.md`
- **Universal skills** → `~/.claude/plugins/heymegabyte-agent-skills/<NN-skill-name>/SKILL.md`
- **User-level overrides** → `~/.claude/CLAUDE.md` § Local Overrides
- **Project-level rules** → `<project>/.claude/rules/<topic>.md` (path-scoped)
- **Project memories** → `~/.claude/projects/<encoded-path>/memory/<name>.md` + index in `MEMORY.md`
- **Brian preferences** → `rules/brian-preferences.md`
- **Stack preferences** → `rules/code-style.md`
- **Recurring shortcomings** → `rules/monitor-orchestration.md` § Known shortcomings
