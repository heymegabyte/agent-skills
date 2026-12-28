## Why

The composite action expands category globs in the caller's repository. A clean consumer can receive no categories and still see a success notice. The hardcoded range also omits newer skills.

## What Changes

- Install skills declared by the action's own manifest together with routing resources and tool-specific files.
- Keep input data outside generated shell commands and preserve existing consumer instructions.

## Capabilities

### New Capabilities

- `install-action-catalog` defines the local composite action installation contract.

## Impact

The action requires Bash and Python 3 on a Unix runner. Targets must be workspace-relative. No new workflow, scheduler or network operation is introduced.
