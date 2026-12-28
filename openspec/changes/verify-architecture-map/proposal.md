## Why

The map lists 28 agents and 24 local hooks, truncates decimal versions, and reads a personal hooks directory. The shared checkout has 49 canonical profiles plus six aliases and three plugin hook declarations. This can misdirect new contributors and publish machine-specific information.

## What Changes

- Build a reproducible index from repository metadata including skill references, packs and MCP variants.
- Add a read-only check that detects stale output and fails on inconsistent input.
- Regenerate the map and test against both the current checkout and isolated mutations.

## Impact

Generation requires Node 24, Python 3 and PyYAML 6, matching existing catalog checks. Only checkout documentation changes. No hook or server is started.
