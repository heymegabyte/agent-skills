---
description: Use /fast-fix for a small presentational change through /ship when the inspected files and risk classification support targeted checks.
argument-hint: "<tiny change, optionally on a domain>"
---

# /fast-fix

Use the `/ship` workflow for a small, independently reversible visual or copy change. Never downgrade the computed risk lane.

## Confirm the scope

- Run `node .claude/control-plane/ccctl.mjs plan "update icon" --files public/icon.svg` with the actual intent and changed paths. Recheck after editing. A classification before discovering files is provisional.
- Proceed in the fast lane only when the classifier returns `fast` and the change is confined to verified low-risk presentation files.
- Follow the normal or high lane from `/ship` for behavior changes, unknown impact, configuration edits, authentication, migrations or failed targeted checks. Preserve all project release gates.

## Test and release

- Reproduce the issue and add a regression check. Run relevant unit, type and build checks. Inspect the rendered result and accessibility at the required breakpoints.
- Use the single release owner, rollback reference and cache plan from `/ship`. Verify the running revision and visible outcome through `/verify-production`.
- Reuse an isolated browser session where safe. Clean up task-owned resources and report the actual evidence using the `/ship` headings.
