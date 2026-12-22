#!/usr/bin/env sh
# SessionStart hook — surface the OpenSpec change-ownership invariant + active owned work.
#
# Emits AGENT CONTEXT on stdout (machine-facing, injected into the session — NOT human terminal
# UI, so plain text is correct and this is exempt from terminal-styling). Read-only, bounded,
# idempotent, recursion-safe, launches no model. Scoped: the active-change listing only runs when
# the cwd is an OpenSpec repo. Canonical: rules/openspec-change-ownership.md
printf '%s\n' "OpenSpec change-ownership invariant — plan & decompose early into coherent OpenSpec changes; each active change has exactly ONE owning agent instance that performs every subtask; parallelize ACROSS changes, not within one; capture high-value recommendations into OpenSpec the moment they surface. Claim/own a change via bin/change-ownership.ts. Detail: rules/openspec-change-ownership.md."
if [ -d openspec/changes ] && [ ! -L openspec ] && [ ! -L openspec/changes ]; then
  if ! node "$(dirname "$0")/session-changes.mjs" 2>/dev/null; then
    printf '\nChange and ownership listings unavailable. Check the plugin installation and Node version.\n'
  fi
fi
exit 0
