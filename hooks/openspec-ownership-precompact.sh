#!/usr/bin/env sh
# PreCompact hook — remind the agent to persist ownership + progress + newly-discovered
# recommendations into OpenSpec BEFORE context is compacted.
#
# Emits AGENT CONTEXT on stdout (machine-facing, exempt from terminal-styling). Read-only,
# bounded, idempotent, recursion-safe, launches no model. Canonical: rules/openspec-change-ownership.md
printf '%s\n' "Before compaction, persist the change OWNER via bin/change-ownership.ts (owner.json), PROGRESS in tasks.md, DECISIONS in design.md and new RECOMMENDATIONS in proposal.md. Verify the saved records under openspec/changes/<id>/ before handoff. Keep ownership through completion verification."
exit 0
