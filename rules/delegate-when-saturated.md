---
last_reviewed: 2026-12-21
superseded_by: null
name: "delegate-when-saturated"
priority: 2
pack: "core"
triggers:
  - "saturated"
  - "context full"
---

# Delegate When Saturated

Use an independent worker when context pressure is high and a bounded outcome can be verified from a short brief.

## When this fires

- Confirm delegation is authorized, the provider is available and the work can proceed independently.
- Use [provider policy](agent-provider-policy.md) for routing. Give one owner the entire change, including tests, documentation and fixes.
- For work already owned, use read-only review or reconcile ownership before transfer. Keep dependent steps with the same owner.
- If no worker is available, use bounded reads, smaller verification steps and [context recovery](agent-self-manages-context.md).

## The minimal-brief contract

- Identify the goal, repository, revision, owned paths and excluded surfaces. Include the relevant instructions and acceptance checks.
- Name exact symbols and known dependencies. Require the owner to check current source and callers before editing.
- State permissions, release ownership and stop conditions. A brief cannot grant access beyond the parent task.
- Ask for changed paths, observed results, failures and unresolved risks. Retain logs locally when appropriate.

## Parallelism

- Check shared generated files, deployment leases, worktrees, ports and test accounts before dispatch. Serialize conflicting writers.
- Use [change ownership](openspec-change-ownership.md) to split independent outcomes. Avoid dividing a single checklist among writers.
- Check the client's actual instruction discovery and available context. A separate worker may load different files, tools and permissions.

## The orchestrator's job during delegation

- Track handles and scope. A status timeout requires rechecking the existing worker before considering replacement.
- Review returned changes against the brief and rerun integration checks. Preserve unrelated edits and route defects back to their owner.
- Report what was verified, what remains in progress and which provider capabilities were unavailable.
