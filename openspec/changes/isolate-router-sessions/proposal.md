## Why

The router flattens project paths, ignores cache age and writes directly to shared JSON. Parallel hooks can lose selections or read partial files.

## What Changes

- Isolate project and session identities, validate cache reads, expire idle history and serialize updates.
- Preserve routing precedence and the public track command. Treat old files as cold caches.
