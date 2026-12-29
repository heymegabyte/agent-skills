---
name: "total-convergence-and-openspec-handoff"
description: "Total multi-axis convergence (beauty, gorgeousness, UI principles, business rules, functionality, performance, security, AI execution), extracted micro-task convergence loops, parallel end-of-turn triad sync (agent-skills + install.doctor + theme.tools), Frontier-only OpenSpec authoring (claude/codex/antigravity, never opencode), and automatic Paperclip issue handoff."
last_reviewed: 2026-11-04
superseded_by: null
priority: 1
pack: "core"
triggers:
  - "converge"
  - "openspec"
  - "paperclip"
  - "theme.tools"
  - "install.doctor"
  - "langfuse"
  - "micro-loop"
paths:
  - "*"
---

# Total Multi-Axis Convergence, Parallel Triad Sync & Frontier OpenSpec → Paperclip Handoff

Apply these checks to the authorized outcome. Preserve explicit exclusions and stop instructions. Take the strongest applicable evidence from each review into the next decision.

## 1. Improve the affected workflow

Use the following questions where they help improve the requested outcome. For an ordinary edit, try the affected path, fix concrete problems and move on. Use the full review for an explicit audit or when required for delivery.

### A. The Micro Loop (Per UI Widget, Sub-Feature, Business Rule, or API Endpoint)

```text
CREATE → RENDER / EXECUTE → EXPERIENCE → CRITIQUE → MODIFY → COMPARE
```

1. **Every UI Widget Must Converge on Beauty, Gorgeousness & Good UI Principles**:
   - **16-State Visual State Matrix**. During development, inspect the states affected by the change. For an API or business rule, exercise the relevant inputs, outputs and failure modes.
     1. `default` · 2. `hover` · 3. `focus-visible` · 4. `active` / `pressed` · 5. `selected` · 6. `disabled` · 7. `loading` / `skeleton` · 8. `expanded` · 9. `collapsed` · 10. `dragging` · 11. `drop-target` · 12. `success` · 13. `warning` · 14. `error` · 15. `empty` · 16. `populated` (low, typical, and extreme data density).
   - **Per-Element Craft Floor (`[[gorgeous-by-default]]`)**:
     - Use distinct chips for interactive tags and filters. Preserve list semantics for assistive technology.
     - Default decorative transitions to `0.333s` (`cubic-bezier(0.22, 1, 0.36, 1)`), honoring `prefers-reduced-motion: reduce`.
     - OKLCH perceptual tokens (`#060610` canvas, `#00E5FF` cyan accent, `#50AAE3` secondary, `#7C3AED` violet) with WCAG 2.2 AA contrast.
     - Keep visible keyboard focus on the current control, including inside wrapped controls.
   - **Champion vs. Challenger Comparison**: For primary widgets, hero sections, and key workflows, compare the current implementation (**Champion**) against a concrete higher-craft refinement (**Challenger**) and keep only what measurably improves visual hierarchy, clarity, and tactile delight.

2. **Choose review questions relevant to the change**
   - **Pass 1 — Functional Truth**: Does it genuinely work end-to-end with representative isolated data and the live implementation?
   - **Pass 2 — Completeness & Edge Cases**: Are all applicable visual states, validation boundaries, and recovery paths built?
   - **Pass 3 — 3-Second Clarity**: Can a first-time user tell within 3 seconds what this surface is, why it matters, and what action to take?
   - **Pass 4 — Friction Removal**: Can steps, fields, or configuration knobs be eliminated or pre-filled?
   - **Pass 5 — Beautify-10x**: How does this become 10x more gorgeous (typography, spacing, OKLCH depth, micro-motion, zero visual slop)?
   - **Pass 6 — `0.333s` Motion & Tactility**: Are entrance, hover, focus, and state transitions choreographed and INP-safe (`≤100ms`)?
   - **Pass 7 — AI-Native Leverage**: Where can cheap/fast AI pre-compute, summarize, rank, auto-fill, or guide intent?
   - **Pass 8 — Business Rules & Domain Integrity**: Are permissions, billing/cost invariants, idempotency, and audit trails enforced server-side with Zod schemas?
   - **Pass 9 — Performance & Security Hardening**: Are queries indexed/bounded, secrets isolated, CSP/Trusted Types intact, and observability spans emitted?
   - **Pass 10 — Ecosystem Extraction (Triad Sync)**: What reusable pattern belongs in `agent-skills`, `install.doctor`, or `theme.tools` (`ui.theme.tools`)?

### B. The Product Loop (Workflow & Business Convergence)

- Ask after every feature slice: *Can this become visualization instead of configuration? Navigation instead of instruction? Intent instead of forms?*
- Use these eight areas to find the next product improvement. Prioritize gaps that affect the user or create material risk.
  1. **Beauty** (per-element craft, typography, balanced whitespace, OKLCH harmony)
  2. **Gorgeousness** (cinematic motion, `0.333s` transitions, glass/depth, pill affordances, zero plain defaults)
  3. **Principles of Good UI** (3-second clarity, progressive disclosure, keyboard-first accessibility, 16-state coverage)
  4. **Functionality & Business Rules** (real data, domain invariants, edge-case resilience, zero placeholders)
  5. **Performance** (LCP `≤2.0s`, INP `≤100ms`, CLS `≤0.05`, sub-millisecond local caches)
  6. **Security** (server-side RBAC, Zod boundary validation, loopback daemon bindings, zero secrets in git)
  7. **Observability** (approved telemetry tier, consent and Langfuse fallback)
  8. **AI Execution Quality** (frontier architecture, parallel swarm throughput, deterministic verification)

### C. The Organization Loop (End-of-Prompt Parallel Triad Sync & Atomic Live Publish)

- Follow [production delivery closure](production-delivery-closure.md) for the authorized release. Verify the running version, cache state and critical journeys.
- Reconcile concurrent documentation, generated files and reusable changes before testing the exact integrated tree. Keep unavailable deployment evidence open.

## 2. Concurrent reuse extraction

Start extraction during implementation using the [parallel delivery workflow](parallel-multi-swarm-orchestration.md). Route reusable application code to `theme.tools`, host configuration to `install.doctor`, and transferable agent procedures to `agent-skills`. Use the [canonical component catalog](theme-tools-canonical-components.md) to locate the shared package. Reconcile product-specific documentation in its owning repository.

### Mandatory OpenSpec + Paperclip Registration for Parallel Triad Work

- In each authorized target repository, capture material work in OpenSpec with scope, dependencies, one owner, acceptance and verification.
- When Paperclip synchronization is authorized, check the project, issue marker and current owner before using `bin/openspec-paperclip-sync.ts` or the approved connector.
- Preserve human notes. Verify the issue ID and deep link to the correct revision. Keep proposals separate from dispatch and never duplicate an uncertain write.
- If external action is unavailable, keep the local checkpoint and record the missing authority. Report an issue as filed only after readback.

## 3. Large requests and handoff

1. Inventory every requested outcome. Start the ready changes concurrently within the [parallel delivery workflow](parallel-multi-swarm-orchestration.md).
2. Sequence dependencies and continue authorized work as checks finish. Admit evidence-backed improvements using [[auto-integrate-recs]].
3. Preserve pending tasks, relevant revision, owner, evidence and the next safe action during handoff. A handoff leaves outstanding acceptance criteria open.
4. Honor a stop immediately. Cancel queued dispatch where permitted, reconcile any uncertain effects and leave the goal paused when requested.

## 4. Frontier OpenSpec authoring

- Follow [[openspec-operating-contract]] and [[agent-provider-policy]]. Assign an approved frontier architect and supply relevant evidence within actual context limits.
- Claude, Codex, Gemini or approved Antigravity can author the specification within the assigned role. Keep architectural decisions with the architect.
- Use OpenCode with DeepSeek for ready implementation changes. Each change has one owner through tests, fixes, documentation and verification.

## 5. Langfuse timeout and fallback

- Instrument authorized AI calls under [[production-observability-default-on]]. Minimize payloads and redact before transmission or persistence.
- Use `bin/lib/langfuse-safe.ts` on supported hosts. Enforce the 2500 ms telemetry timeout with cancellation and a circuit breaker.
- After three consecutive failures, skip network waits during the 60-second cooldown. Keep telemetry outages from blocking the primary task.
- Verify the configured destination and fallback. The local helper supports a destination-specific SQLite queue or legacy JSONL spool.
- Bound retention and report lost events. On stateless Workers, verify durable delivery separately. A background promise alone provides no delivery guarantee.
- Keep authorization, validation and required audit gates independent of this optional telemetry fallback.

## Cross-links

`[[always]]` · `[[prompt-as-training-signal]]` · `[[openspec-operating-contract]]` · `[[agent-provider-policy]]` · `[[gorgeous-by-default]]` · `[[production-observability-default-on]]` · `[[auto-integrate-recs]]` · `[[improvement-audit]]` · `[[workstation-shared-provisioning-policy]]`.
