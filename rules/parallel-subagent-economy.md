---
last_reviewed: 2026-12-21
superseded_by: null
name: "parallel-subagent-economy"
priority: 2
pack: "core"
triggers:
  - "subagent"
  - "parallel"
  - "fan out"
---

# Parallel Subagent Economy & Multi-Swarm Offload (`Claude` · `Codex` · `Gemini` · `OpenCode` DeepSeek)

Parallelize independent changes within authorized capacity. Use [[agent-selection]] to match expertise and [[agent-provider-policy]] to select a provider.

## Decide what can run together

- Map dependencies before dispatch. Give one owner the whole change, including tests, fixes and documentation. Keep related failures together until the shared cause is understood.
- Look for collisions in generated files, worktrees, schemas, ports, test accounts, deployment leases and external state. Serialize conflicting operations.
- Run independent checks and read-only reviews concurrently where useful. Count their resource cost and reserve capacity for integration.
- Delegate suitable bounded changes to OpenCode with DeepSeek under the provider contract. Saving frontier capacity can justify delegation even with little elapsed-time gain.
- Reserve frontier review for architecture, security, hard debugging and acceptance. Use a verified vision-capable Gemini, Codex or Claude session for visual judgment.

## Estimate cost and capacity

- Compare expected serial duration with the longest dependent path plus queueing, setup, reconciliation, testing and retry time.
- Measure actual context use, cache reuse, request limits and result quality. Provider pricing and subscription limits vary. Avoid fixed per-agent dollar estimates.
- Limit parallel work to the smallest of ready changes, client capacity, isolated resources, budget and review capacity. Reassess after each completion or throttle.
- Batch similar observations into one review. Avoid spawning a worker per file when a single owner can verify the outcome coherently.

## Prepare the handoff

- Send a self-contained brief with the objective, exact paths, dependencies, non-goals, acceptance examples, test commands and expected evidence.
- Prefer narrowly scoped context. Inherit conversation history only when supported, authorized and useful. Omit unrelated transcripts and credentials.
- Check the client's documented model, context and tool settings. Distinguish [subagents](https://code.claude.com/docs/en/sub-agents) from [agent teams](https://code.claude.com/docs/en/agent-teams).
- Preserve user settings. Verify that requested capabilities actually loaded before relying on them. Follow [[opus-quota-fallback]] if the preferred route fails.

## Reconcile each wave

1. Record live handles, ownership and checkpoints. Check the same handle after an observation timeout. Reconcile side effects before repeating an operation.
2. Have each owner test its own change. Collect concise findings, paths and evidence. Return failures to the owner for repair.
3. Inspect overlapping assumptions and generated outputs. Run the integrated suite on the final tree. Use one authorized release owner for each deployment.
4. Measure elapsed time, retries, unresolved work and verification quality. Adjust subsequent batches using those observations.

The independent-task discipline draws on [Superpowers](https://github.com/obra/superpowers) by Jesse Vincent under the MIT license.
