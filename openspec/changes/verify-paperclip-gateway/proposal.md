## Why

The CLI imports a compiled local catalog for every command. This prevents a packaged client without the build from running gateway calls. A failed call can trigger an unintended second invocation. The CLI also advertises event streams while only parsing JSON.

## What Changes

- Load the local gateway by fixed relative module names on demand.
- Validate command options, JSON arguments, reply identifiers, pages and completion states.
- Preserve the exact requested tool name and report failures without replaying calls.

## Impact

Requires Node 24 and a compiled checkout for local catalog operations. Live commands target the configured stateless Paperclip gateway contract.
