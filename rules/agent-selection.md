---
last_reviewed: 2026-12-21
superseded_by: null
name: "agent-selection"
priority: 2
pack: "ai"
triggers:
  - "agent"
  - "specialist"
  - "spawn"
paths:
  - ".claude/agents/**"
  - "**/plan*.md"
  - "**/progress.md"
---

# Agent Selection & Diversity

Select a specialist who can own the entire change. Confirm the actual profile, tools, provider capabilities and permissions before dispatch.

## Classify the work

- Identify the outcome, affected files, external state, risk, dependencies and required verification. Include boundaries on writes and spending.
- Consult [[agent-provider-policy]] for provider choice and [[parallel-subagent-economy]] for concurrency. Keep architecture and final acceptance with qualified frontier agents.
- Inspect the [agent catalog](../_router.md#agent-library) and active client. A filename, platform alias or requested model alone cannot prove availability.
- Prefer the most specific qualified profile. If none is available, document the gap and give a capable general worker the same scoped brief.

## Match capabilities

| Work | Candidate profiles | Evidence |
| --- | --- | --- |
| Architecture and contracts | `architect`, `ceo` | Decision, dependencies, typed boundaries and migration plan |
| Application journeys | `fullstack-engineer`, `backend-engineer` | Real user path, failure cases and persisted outcomes |
| Data and migrations | `database-engineer`, `migration-agent` | Rehearsal, compatibility and recovery |
| Experience and design | `theme-tools-designer`, `ui-designer`, `motion-choreographer` | Component reuse, responsive states and reduced motion |
| Browser and integration tests | `qa-verification`, `browser-operator` | Reproduction, assertions and run artifacts |
| Visual and accessibility review | `visual-qa`, `accessibility-auditor` | Reviewed screenshots, structure, keyboard and focus behavior |
| Security and operations | `security-reviewer`, `sre`, `incident-responder` | Permissions, isolation, telemetry and recovery |
| Performance and maintenance | `performance-profiler`, `code-simplifier`, `dependency-auditor` | Before and after measurements and regression tests |
| Content and discovery | `technical-writer`, `content-writer`, `seo-auditor` | Accurate instructions, links and visible metadata |
| Coordination and routing | `swarm-dispatcher`, `model-router` | Owner ledger, approved capacity and verified provider selection |
| Final review and release | `completeness-checker`, `deploy-verifier` | Acceptance gaps, running version and production checks |

Use current project conventions for React, Vite, shared theme.tools components, Hono and Zod. Preserve established project constraints.
For visual judgment prefer Gemini, then a vision-capable Codex or Claude session. Keep screenshot review independent of mechanical test generation.

## Assignment record

Before parallel dispatch record the owner, purpose, scope, exclusions, interfaces, deliverable and verification for each change.
Include a short reason when a relevant specialist was unavailable or rejected. Record actual assignments separately from proposed ones.

## Agent Diversity Review

- Confirm every change has one owner through implementation, tests, documentation, fixes and verification. Reviewers report findings to that owner.
- Check for duplicate work, missing expertise and unsupported permissions. Evaluate architecture, security, UX, tests and observability where relevant.
- Capture a reusable improvement when repeated evidence justifies it. Respect the scope and authority of project and shared settings.

## Agent report

Return the mission, inspected and changed paths, decisions, test commands and results, evidence locations, residual risks and pending work.
Reviewers distinguish blocking issues from recommendations. Identify unverified outcomes explicitly. The integrator checks the combined result against the original request.
