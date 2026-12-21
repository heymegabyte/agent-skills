## Why

The default monitor file uses an unsupported envelope and extra properties. The test watcher filters JSON through a human-text pattern. The run watcher neither selects an exact run nor separates command failure from a failed workflow.

## What Changes

- Ship a native monitor array with skill-specific activation and explicit project selection.
- Run only local project tools or an explicitly chosen remote target. Forward bounded categories instead of arbitrary process output.
- Validate package contents, malformed inputs and child exit handling offline.

## Capabilities

### New Capabilities

- `qualify-plugin-monitors` covers optional local and remote monitors.

## Impact

Opt-in is per session, project and monitor. Only monitor configuration, its launcher, tests and distribution lists change. Existing sessions do not activate new services.
