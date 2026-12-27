---
name: agent-org-chart-registry
description: "Use when assigning work across the fleet — resolve the role→capability→fallback registry (who reports to the CEO, what each agent owns, who covers when one is unavailable) instead of dispatching to undifferentiated generic agents."
last_reviewed: 2026-12-26
priority: 2
pack: core
triggers:
  - "org chart"
  - "which agent"
  - "role registry"
  - "agent capabilities"
  - "fallback agent"
  - "who owns"
paths: ["*"]
---

# Agent Org-Chart + Capability Registry

The fleet has 50+ agent profiles but dispatch needs a canonical map: who reports to the CEO, what each role owns, and the fallback when one is unavailable. Match the role to the capability; never fan out undifferentiated generic agents where a named specialist exists ([[agent-selection]], [[drift-detection]] agent-drift signals).

## The registry (what it declares)

- For each role: owner scope (what changes it may own), required capabilities/tools, model tier + provider lane ([[agent-provider-policy]]), and an ordered fallback chain. The CEO is the apex; specialists (architect, fullstack, QA, devsecops, release, FinOps, …) report in.
- Source it from `agents/*.md` profiles into one index (an `agents/ORG` generated map) so there is a single reconcilable structure, not a hand-list that drifts. Regenerate from the profiles; never maintain a divergent copy ([[one-canonical-seam]]).
- Visual QA routes to a vision-capable lane (Gemini → Codex → Claude), never DeepSeek. Architecture/OpenSpec authorship is frontier-only ([[agent-provider-policy]]).

## How dispatch uses it

- The CEO resolves role → owner instance before assigning a [whole change]([[openspec-change-ownership]]); one owner per change through verification. To add implementers, split into more changes, not more owners-per-change.
- On a role's unavailability, follow the fallback chain and record the substitution + reason. A model alias or an available runner does not itself establish a role identity ([[agent-provider-policy]] durable-agents).
- Avoid overlapping scope: two agents owning the same files/concern is drift — reconcile before dispatch ([[parallel-multi-swarm-orchestration]], [[parallel-subagent-economy]]).

## Verify

- Does every active assignment name a specific role + owner instance from the registry, with a fallback? Are there two agents with overlapping scope on the same change? The latter is the anti-pattern this prevents.
