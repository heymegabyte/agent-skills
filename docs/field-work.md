# Field notes for focused changes

Start with the product change a person can use. Pick the shortest check that can show whether it works. Keep the project's required release checks and add coverage for concrete risks.

## Choose the right context

- Use a path or an exact search for a known file, string or setting. Use structural navigation for a symbol with several callers. Confirm the active root before using an index.
- For a design reference, record the layout, type, spacing, colors and interaction states. Map them to shared components and check the changed flow at the widths it affects.
- For an iOS change, choose a simulator by its identifier, use a test account and capture the affected flow. Clean up only the processes and fixtures the task created.
- For search work, separate observed queries, ranking changes and crawl evidence from assumptions. Link the source for each finding and choose a concrete content or navigation improvement.

## Keep work contained

- Compare the Git root, common directory, branch tip and active worktrees before editing. Check nested repositories independently. An outer checkout can look clean while an inner one has unpublished commits.
- Preserve a submodule's pinned revision in the repository that owns it. Verify the exact commit is reachable there before retiring a local branch. Keep uncommitted edits with their owner.
- For operational analysis, use database-enforced read-only access and a bounded query. Retrieve only the columns needed and omit identifiers from shared evidence.
- For an incident, record impact, recovery, cause and the smallest change that would prevent a repeat. Keep one owner for that change. Avoid adding an unrelated review cycle.
- When writing a skill, explain when to use it, when to skip it and how to verify the intended result. Keep optional diagnostics outside the default build path.

Use the current [structural navigation guidance](../rules/structural-code-tools-mastery.md), [workspace lifecycle](../rules/parallel-multi-swarm-orchestration.md#local-workspace-lifecycle) and [main branch policy](../rules/main-only-branch.md). The October source notes are preserved in the second parent of this merge for reference.
