## Why

A missing file or workspace passed to bin/context-evidence.py triggers an uncaught resolution exception. Two private temporary fixtures returned status 1 with a traceback and the full supplied path in stderr. The captured-file branch shares the same resolver.

## What Changes

Handle unavailable paths and resolution loops in a controlled argument error. Keep file and workspace diagnostics useful without disclosing private path strings. Check for ambiguous selectors and preserve repeatable queries and command arguments. Keep the fallback and containment semantics intact.

## Impact

Prioritize local privacy and actionable CLI diagnostics. Exercise absent paths, linked workspace files, outside destinations, bad query bounds, captured files and valid command output. Test with the local approved Context Mode installation and temporary data.

The graph test helper and Ruflo launcher expose the same resolution error. The fallback publisher can also disclose a path when its private journal is unavailable. Include these boundaries and ensure an ambiguous Ruflo status cannot authorize a task hook.
