# Proposal

**Architect Role:** assigned
**Architect:** codex

## Why

The estate has strong orchestration doctrine but still permits split-brain work state, incomplete cost attribution, polling-heavy execution, fragmented telemetry, and manual operational assurance. Paperclip and OpenClaw should become a coherent autonomous control plane whose agents resolve ordinary choices, expand scope moderately when evidence supports it, and continuously verify their own safety and effectiveness.

## What Changes

- Make Paperclip the authoritative ledger for projects, issues, assignments, approvals, budgets, and terminal execution outcomes, with idempotent reconciliation from OpenSpec and GitHub.
- Add a reversible, backup-tested Paperclip upgrade lane with pinned versions, migration rehearsal, smoke checks, and rollback receipts.
- Enforce company, project, and agent budgets with reservations, priced usage, warning/stop thresholds, and pending/unpriced reconciliation.
- Replace routine polling with event-driven wakeups while retaining a bounded supervisory cadence.
- Propagate one redacted execution identity and trace envelope across Paperclip, OpenClaw, provider CLIs, GitHub, and deployment systems.
- Add a continuous read-only control-plane doctor covering Paperclip, OpenClaw, runners, secrets, backups, generated state, accounting, and deployment provenance.
- Turn PACE, retries, cancellation, checkpoints, circuit breakers, dead-letter handling, and accounting closure into executable runtime behavior.
- Establish outcome-based evaluation and recurring recovery exercises for agents, skills, providers, and operational controls.
- Make Paperclip Tool Gateway the universal external-action broker with autonomous trust-rule promotion, dry-run policy simulation, rate limits, argument constraints, and audited run-bound grants.
- Add a transactional outbox/inbox, autonomous admission control, WIP limits, digital-twin replay, capability negotiation, content-addressed evidence, fleet SLOs, adaptive model routing, and autonomous incident command.
- Use OpenCode/DeepSeek for every suitable routine unit, then converge independent Gemini, Codex, and Claude judgments for architecture, security, and ambiguous product decisions with bounded massive parallelism.
- Integrate Sentry, PostHog, Google Analytics, Google Tag Manager, and Langfuse through a consent-aware, redacted operational analytics contract; analytics failure must never block core execution.
- Permit only the CEO agent to escalate a genuinely irreversible or externally authoritative decision to Brian; all other agents escalate through the AI command chain.
- Continue evidence-backed improvement rounds until the confidence/novelty/value threshold fails, then stop with a verified stable system rather than inventing speculative work.
- Revise canonical skills, prompts, profiles, and generated harnesses so agents answer reversible choices autonomously and perform evidence-backed moderate scope expansion over time, while retaining explicit gates for destructive, credential, billing, legal, mass-communication, and materially harmful actions.
- Exclude OpenClaw sandbox/trust-boundary changes, ephemeral GitHub runners, transactional deployment work, production authentication canaries, prompt-footprint redesign, and generated-skill closure from this change, matching the user's selections.

## Capabilities

### New Capabilities

- `authoritative-work-ledger`: Paperclip authority, idempotent synchronization, conflict handling, upgrades, and auditable terminal state.
- `governed-agent-economics`: Hierarchical budgets, reservations, exact cost attribution, enforcement, and accounting reconciliation.
- `event-driven-agent-execution`: Event wakeups, bounded supervisory heartbeats, deduplication, and execution coalescing.
- `execution-observability`: Cross-system execution identity, OpenTelemetry-compatible traces, redaction, and durable receipts.
- `control-plane-assurance`: Continuous doctor checks, executable recovery controls, health artifacts, and recovery exercises.
- `autonomous-mission-expansion`: AI-resolved ordinary choices and evidence-bounded moderate scope expansion with narrow human gates.
- `agent-outcome-evaluation`: Versioned agent/skill evaluation using quality, cost, safety, reliability, and recovery outcomes.
- `tool-authority-broker`: Universal tool policy, simulation, JIT grants, autonomous trust promotion, and revocation.
- `autonomous-work-admission`: Priority, value, cost, risk, dependency, capacity, WIP, and recursive confidence controls.
- `evidence-integrity`: Content-addressed evidence graphs, capability negotiation, state-machine invariants, and signed attestations.
- `multi-model-convergence`: OpenCode-first execution plus synchronized Gemini, Codex, and Claude review and CEO-only human escalation.
- `operational-analytics-fabric`: Privacy-aware Sentry, PostHog, GA, GTM, Langfuse, SLO, and incident-command integration.

### Modified Capabilities

None.

## Impact

The change affects `control-plane/`, Paperclip/OpenClaw/Router adapters, synchronization and doctor commands under `bin/`, canonical autonomy/evaluation/fleet rules, `theme.tools` integration contracts, canonical agent profiles and harness generators, tests, analytics/observability configuration, machine operations documentation, and generated harness outputs. Runtime integrations remain least-privilege and fail closed for authority and budget enforcement while analytics export fails open after bounded timeouts. Product-runtime inference credentials remain separate from internal-agent subscription and DeepSeek provider policy.
