## Why

Seven standalone programs still compare argv data to a module path. A matching eval argument can start CLI handling on import. The affected files include fleet sync and release commands, so testing must isolate their handlers.

## What Changes

Use the verified module identity helper in the remaining programs where packaging permits. Update standalone installation dependencies and tests together. Reproduce ordinary imports, eval, direct execution and installed aliases using private fixtures. Preserve command options, exit statuses and existing output.

## Impact

High priority. Verify all seven call sites, test fixtures, installed dependencies, catalog, and release packaging. Do not use a real synchronization or publication as a test.
