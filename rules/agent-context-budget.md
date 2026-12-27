---
name: agent-context-budget
description: "Use during any long-running agent task — compact before 60% context, clear stale tool results, keep subagent summaries to 1-2K tokens, and checkpoint. Keeps long-horizon runs coherent and token-efficient (Anthropic context-engineering quantified gains)."
last_reviewed: 2026-12-26
priority: 2
pack: core
triggers:
  - "context budget"
  - "compaction"
  - "context window"
  - "clear tool results"
  - "context rot"
paths: ["*"]
---

# Agent Context Budget

Context is a finite resource with diminishing returns — every token attends to every other. Manage it deliberately on long runs; the gains are measured, not cosmetic (Anthropic: tool-result clearing +29%, context-editing + memory tool +39%, −84% tokens on a 100-turn run).

## The discipline

- **Compact before 60%.** Keep usage under ~40% in steady state; run a high-fidelity summary before ~60% and reinitiate. Preserve goal, constraints, decisions, owners, revisions, open risks, and the next verifiable action ([[agent-self-manages-context]] checkpoint).
- **Clear stale tool results.** A tool result used many steps ago is rarely needed again — the safest, lightest compaction. Keep large outputs out of the window (approved local storage / Context Mode) and inspect bounded excerpts ([[context-hydration]]).
- **Subagents return 1–2K-token summaries**, not raw transcripts. The lead orchestrates; specialists work in clean windows and hand back condensed findings ([[parallel-subagent-economy]], [[delegate-when-saturated]]).
- **Note-take externally.** Persist milestones/roster/checkpoints to durable memory ([[agent-durable-memory-mem0]]) + `progress.md` so a resumed or compacted agent reconstructs context instead of re-deriving it.

## Not a stop condition

- Context-budget discipline manages HOW to work long, never a reason to defer a confident idea — delegate volume to the cheap rail and keep going ([[effort-budget-not-a-stop-condition]]). The 200k readout is informational.

## Verify

- On a long run, did you compact before 60% and checkpoint, or drift to overflow? Did subagents return summaries or dump raw output into the lead's window?
