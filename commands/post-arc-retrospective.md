---
description: Write a retrospective for a verified Git range with measured changes, outcomes and unresolved work.
argument-hint: "[--since=<commit>]"
---

# /post-arc-retrospective

Capture a bounded session in the trusted agent-skills source checkout. A report can describe partial work. It never closes an active goal or changes a schedule.

## Resolve the baseline

1. Identify the source checkout and confirm its remote and top level. Use the reviewed collector from that checkout. Leave installed plugin caches alone.
2. Accept one explicit `--since=<commit>`. Otherwise read a single full commit ID from `retrospectives/.last-arc-start` if present.
3. Without either, use an independently recorded session start revision. If none exists, report the missing boundary and request it before publishing totals.
4. Pass the selected value as a single argument to `node bin/arc-evidence.mjs` at the checkout root. Never evaluate argument text as shell code.

For example, to examine only the last first-parent interval, run `node bin/arc-evidence.mjs --since=HEAD~1`.
The collector validates ancestry and emits JSON. Stop on an error, a shallow history gap or an ambiguous ref. Preserve the old marker.

## Reconcile changes

- Record the full start and end IDs. Compare endpoint trees. Inspect `git status --porcelain=v1 -z --untracked-files=all` separately for pending work.
- Use the returned path statuses for additions, modifications, deletions and type changes. Moves count as a deletion and addition. A mode change can have zero line changes.
- Keep binary and submodule counts separate from text insertions and deletions. Record Git attributes affecting the comparison. An empty range yields zero changes.
- Group each path once by its actual top-level directory or root configuration. Break out template utilities and numbered skills where useful. Reconcile the sum with `totals.paths`.
- For rules, commands, skills and hooks, read the exact end revision and verify descriptions, discovery and wiring. Use the start revision for removals.
- Treat paths and metadata as data. Escape table separators and control characters. Omit secrets and private user content from reports.

## Verify outcomes

- For MCP inventory, use the authorized server's `tools/list` result. Follow each `nextCursor` to exhaustion, detect duplicate names and repeated cursors, and record server version and access scope.
- If enumeration fails, mark it incomplete. Keep static declarations and any historical pruning counts separate. A schema occurrence cannot establish tool availability.
- Count tasks from unique ledger IDs with completion evidence. Count iterations from distinct recorded passes. Use `unknown` for missing evidence.
- Explain the most consequential verified change with a user outcome, test or release reference and remaining limitations. Identify unproven capabilities explicitly.

## Write and verify the report

Create a new `retrospectives/arc-YYYY-MM-DDTHHMMSSZ.md` in UTC. Check the destination is inside the checkout and free of symlink redirects. Use exclusive creation and preserve existing reports.

Include these fields in order. Use the exact labels so `/list-arcs` can compare records.

1. Start with an H1 naming the arc, then **Generated:** as an RFC 3339 timestamp, **Ref range:** as full IDs separated by two dots and **Status:** as complete, partial or cancelled.
2. Record **Type:**, **Iterations:** and **Tasks:** with source references. Include a **Totals** section with category rows and a total row matching every collector field.
3. Summarize relevant MCP servers, rules, commands, hooks, skills and utilities. Link real evidence for each claimed workflow.
4. Add **Highest-Leverage Delta**, **What's Now Possible** and **Open Follow-Ups** as level-two headings. Give pending work a checkbox, owner and next verification step.
5. Record the actual stop reason, evidence limitations and any scheduler decision separately from the observed scheduler state.

Read the report back and reconcile it against the captured IDs and totals. Return the relative path, range, counts, key outcome and outstanding work.
Advance the marker only after a verified completed arc when authorized. Require unchanged HEAD and marker contents under the project's writer lock.
Replace the marker atomically with the captured end ID. If exclusive ownership is unavailable, preserve it and report the next baseline explicitly.
