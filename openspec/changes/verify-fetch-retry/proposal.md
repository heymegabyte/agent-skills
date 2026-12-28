## Why

Node 24 rejects the template's constructor parameter properties during import. Automatic retries can duplicate unkeyed writes, ignore cancellation and retry before a server's deadline. The circuit allows multiple simultaneous recovery requests.

## What changes

- Preserve the named exports and make their TypeScript directly executable.
- Restrict replay to repeatable operations and bodies. Respect caller cancellation and server delay limits.
- Serialize recovery attempts and isolate stale outcomes from newer circuit states.
- Exercise the public API in a standalone offline Node test file.

## Impact

Unkeyed POST and PATCH requests get one attempt unless the caller opts into idempotency. A server delay beyond the local cap returns the HTTP response to the caller. The application must confirm that its server actually honors idempotency keys.
