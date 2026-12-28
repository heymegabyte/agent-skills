## Why

The Paperclip Codex launcher assumes GNU realpath, stat and sha256sum.
Stock macOS fails before the pinned server can start. An executable directory can also pass the Node path check.

## What Changes

- Preserve the pinned server digest, run identity, private state and stdio contract across macOS and Linux.
- Reject redirected paths, incorrect file kinds and unexpected permission bits before launch.

## Capabilities

### New Capabilities

- `verify-paperclip-context-launch` covers platform checks for the existing run-scoped Codex evidence launcher.

## Impact

The standalone launcher and offline tests change. No worker registration, graph permissions or tool allowlists change.
