## Why

The release command omits tests that caught prompt disclosure and malformed governed input. A passing catalog can miss regressions in shipped entrypoints.

## What Changes

- Run offline prompt, routing, planning and orchestration checks through the catalog.
- Keep the native Bun handoff independently runnable and document its prerequisite.

## Impact

This changes source checkout verification only. The packaged CLI and deployed hooks retain their behavior.
