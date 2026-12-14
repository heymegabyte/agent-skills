## Why

Deno ignored six agent aliases and reported success. Glob checks alone cannot prove which files Deno will upload.

## What Changes

- Compare a real Deno dry run with selected tracked files and verify all excluded aliases have canonical targets.
- Expose a checkout command for maintainers and keep the offline catalog tests independent of Deno.

## Impact

Requires Deno for the explicit dry run. The command never uploads. Existing runtime-selected imports remain visible in diagnostics.
