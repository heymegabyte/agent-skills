## Why

Node 24 eval imports can receive a module filename as data in argv[1]. A reviewer reproduced a false direct-execution result on 24.24.0. Importing a utility could trigger its CLI side effects.

## What Changes

Prioritize native import.meta.main at every consumer of bin/cli-entrypoint.ts. Keep compatible older runtimes and symlink behavior. Verify versions before choosing a fallback. Include tests/run-catalog.mjs.

## Impact

High priority. Check direct execution, symlink launches, eval data arguments, query-qualified URLs, stdin and ordinary imports. Verify on supported runtimes with isolated fixtures. No real external commands should execute during import.

See [Node entrypoint semantics](https://nodejs.org/api/esm.html#importmetamain) and [process arguments](https://nodejs.org/docs/latest-v24.x/api/process.html#processargv).
